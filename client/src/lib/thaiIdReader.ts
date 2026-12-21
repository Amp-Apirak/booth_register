/**
 * Universal Thai National ID Smart Card reader client.
 * Calls the configured Local Reader HTTP endpoint (default: http://localhost:40300/api/thaiid/read)
 * and normalizes responses from common Thai ID reader software packages.
 */
export interface ThaiIdCardData {
  fullname: string;
  id_card_no: string;
  birth_date: string;
  gender: string;
  id_card_address: string;
  photo: string;
}

const cleanThaiText = (s: string): string =>
  s.replace(/#+/g, ' ').replace(/\s+/g, ' ').trim();

/** Collect all nested plain objects up to depth 4 so deeply-nested reader payloads still match. */
const collectObjects = (root: unknown, depth = 0, out: Record<string, unknown>[] = []): Record<string, unknown>[] => {
  if (!root || typeof root !== 'object' || depth > 4) return out;
  if (Array.isArray(root)) {
    if (root.length > 0) collectObjects(root[0], depth + 1, out);
    return out;
  }
  const rec = root as Record<string, unknown>;
  out.push(rec);
  for (const val of Object.values(rec)) {
    if (val && typeof val === 'object') {
      collectObjects(val, depth + 1, out);
    }
  }
  return out;
};

const pickStrFromObjects = (objects: Record<string, unknown>[], keys: string[]): string => {
  // Exact match first across all objects
  for (const obj of objects) {
    for (const k of keys) {
      const v = obj[k];
      if (typeof v === 'string' && v.trim()) return v.trim();
      if (typeof v === 'number' && Number.isFinite(v)) return String(v);
    }
  }
  // Case-insensitive fallback
  const lowerKeys = keys.map((k) => k.toLowerCase());
  for (const obj of objects) {
    for (const [objKey, v] of Object.entries(obj)) {
      if (lowerKeys.includes(objKey.toLowerCase())) {
        if (typeof v === 'string' && v.trim()) return v.trim();
        if (typeof v === 'number' && Number.isFinite(v)) return String(v);
      }
    }
  }
  return '';
};

const toBuddhistYear = (year: number): number => (year > 0 && year < 2400 ? year + 543 : year);

const formatBirthDate = (raw: string): string => {
  const s = raw.trim();
  if (!s) return '';

  // DD/MM/YYYY or DD-MM-YYYY (e.g. 05/04/2535 or 05-04-1992)
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const day = dmy[1].padStart(2, '0');
    const month = dmy[2].padStart(2, '0');
    const year = toBuddhistYear(Number(dmy[3]));
    return `${day}/${month}/${year}`;
  }

  // YYYY-MM-DD or YYYY/MM/DD (e.g. 1992-04-05 or 2535-04-05)
  const ymd = s.match(/^(\d{4})[\/\-](\d{1,2})[\/\-](\d{1,2})/);
  if (ymd) {
    const year = toBuddhistYear(Number(ymd[1]));
    const month = ymd[2].padStart(2, '0');
    const day = ymd[3].padStart(2, '0');
    return `${day}/${month}/${year}`;
  }

  // 8 compact digits: either DDMMYYYY (e.g. 05042535) or YYYYMMDD (e.g. 25350405 / 19920405)
  const compact = s.replace(/\D/g, '');
  if (compact.length === 8) {
    const first4 = Number(compact.slice(0, 4));
    const last4 = Number(compact.slice(4, 8));
    const first2 = Number(compact.slice(0, 2));
    const mid2 = Number(compact.slice(2, 4));
    // Prefer DDMMYYYY when last 4 digits are a plausible year (1900-2699) and DD/MM are valid
    if (last4 >= 1900 && last4 <= 2699 && first2 >= 1 && first2 <= 31 && mid2 >= 1 && mid2 <= 12) {
      return `${compact.slice(0, 2)}/${compact.slice(2, 4)}/${toBuddhistYear(last4)}`;
    }
    if (first4 >= 1900 && first4 <= 2699) {
      return `${compact.slice(6, 8)}/${compact.slice(4, 6)}/${toBuddhistYear(first4)}`;
    }
  }

  return s;
};

const normalizeGender = (raw: string): string => {
  const g = raw.trim().toLowerCase();
  if (!g) return '';
  if (g === '1' || g === 'm' || g === 'male' || g === 'ชาย' || g === 'นาย') return 'ชาย';
  if (g === '2' || g === 'f' || g === 'female' || g === 'หญิง' || g === 'นาง' || g === 'นางสาว') return 'หญิง';
  return raw.trim();
};

const normalizePhoto = (raw: string, readerUrl?: string): string => {
  const s = raw.trim();
  if (!s) return '';
  if (s.startsWith('data:image/')) {
    const commaIdx = s.indexOf(',');
    if (commaIdx !== -1) {
      return `${s.slice(0, commaIdx + 1)}${s.slice(commaIdx + 1).replace(/\s+/g, '')}`;
    }
    return s;
  }
  if (s.startsWith('http://') || s.startsWith('https://')) return s;
  // Relative URL path (never confuse JPEG base64 `/9j/...` with a URL path)
  if (s.startsWith('/') && !s.startsWith('/9j/') && s.length < 300 && readerUrl) {
    try {
      return `${new URL(readerUrl).origin}${s}`;
    } catch {
      return s;
    }
  }
  const b64 = s
    .replace(/^data:[^;]+;base64,/i, '')
    .replace(/\s+/g, '')
    .replace(/-/g, '+')
    .replace(/_/g, '/');
  if (!b64 || b64.length < 32) return '';
  const mime = b64.startsWith('iVBORw0KGgo')
    ? 'image/png'
    : b64.startsWith('Qk')
    ? 'image/bmp'
    : b64.startsWith('R0lGOD')
    ? 'image/gif'
    : 'image/jpeg';
  return `data:${mime};base64,${b64}`;
};

export function normalizeThaiIdPayload(json: unknown, readerUrl?: string): ThaiIdCardData {
  const root = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>;
  const primary =
    root.data && typeof root.data === 'object'
      ? root.data
      : root.result && typeof root.result === 'object'
      ? root.result
      : root.card && typeof root.card === 'object'
      ? root.card
      : root;

  const objects = collectObjects(primary);
  if (primary !== root) objects.push(root);

  const prefix = pickStrFromObjects(objects, [
    'thPrefix', 'prefix_th', 'prefixTh', 'title_th', 'titleTh', 'thTitle', 'th_title',
    'PrefixNameTh', 'TitleTh', 'th_prefix', 'namePrefix', 'prefix', 'title',
  ]);
  const first = pickStrFromObjects(objects, [
    'thFirstName', 'th_firstname', 'th_fname', 'thFname', 'firstNameTh', 'first_name_th',
    'FirstNameTh', 'fname_th', 'fnameTh', 'firstName', 'first_name', 'fname', 'FirstName',
  ]);
  const middle = pickStrFromObjects(objects, [
    'thMiddleName', 'middleNameTh', 'middle_name_th', 'th_mname', 'middleName',
  ]);
  const last = pickStrFromObjects(objects, [
    'thLastName', 'th_lastname', 'th_lname', 'thLname', 'lastNameTh', 'last_name_th',
    'LastNameTh', 'lname_th', 'lnameTh', 'lastName', 'last_name', 'lname', 'LastName',
  ]);
  const combinedName = cleanThaiText([prefix, first, middle, last].filter(Boolean).join(' '));
  const rawFullname = pickStrFromObjects(objects, [
    'fullname', 'fullName', 'full_name', 'fullname_th', 'fullnameTh', 'FullNameTh',
    'thName', 'th_name', 'th_fullname', 'thFullname', 'name_th', 'nameTh',
    'thaiName', 'thai_name', 'name', 'Name', 'displayName', 'enName', 'en_fullname', 'FullNameEn',
  ]);
  const fullname = cleanThaiText(rawFullname) || combinedName;

  const addrParts = [
    pickStrFromObjects(objects, ['houseNo', 'house_no', 'HouseNo']),
    pickStrFromObjects(objects, ['moo', 'Moo', 'villageNo']),
    pickStrFromObjects(objects, ['soi', 'Soi', 'lane']),
    pickStrFromObjects(objects, ['road', 'Road', 'street']),
    pickStrFromObjects(objects, ['tumbol', 'tambon', 'tambol', 'subdistrict', 'sub_district', 'Subdistrict', 'Tambol']),
    pickStrFromObjects(objects, ['amphur', 'amphoe', 'district', 'District', 'Amphoe']),
    pickStrFromObjects(objects, ['province', 'Province', 'changwat']),
  ].filter(Boolean);

  const rawAddress = pickStrFromObjects(objects, [
    'address', 'Address', 'fullAddress', 'full_address', 'addr', 'id_card_address',
    'thAddress', 'th_address', 'address_th', 'addressTh', 'AddressTh',
  ]);
  const address = cleanThaiText(rawAddress || addrParts.join(' '));

  const rawPhoto = pickStrFromObjects(objects, [
    'photo', 'Photo', 'photoBase64', 'photo_base64', 'image', 'Image', 'imageBase64', 'image_base64',
    'img', 'picture', 'Picture', 'pictureBase64', 'portrait', 'Portrait', 'face', 'faceImage',
    'face_image', 'avatar', 'base64', 'Base64', 'photoUrl', 'photo_url', 'imageData', 'image_data',
  ]);

  return {
    fullname,
    id_card_no: pickStrFromObjects(objects, [
      'cid', 'CID', 'id_card', 'idCard', 'id_card_no', 'idCardNo',
      'citizenId', 'citizen_id', 'CitizenNo', 'citizenNo', 'citizen_no',
      'idNo', 'id_no', 'nationalId', 'national_id', 'pid', 'PID', 'cardNo', 'card_no',
    ]),
    birth_date: formatBirthDate(
      pickStrFromObjects(objects, [
        'birth_date', 'birthDate', 'BirthDate', 'dob', 'DOB',
        'dateOfBirth', 'date_of_birth', 'birthday', 'Birthday', 'thBirthDate', 'birth_date_th',
      ])
    ),
    gender: normalizeGender(
      pickStrFromObjects(objects, ['gender', 'Gender', 'sex', 'Sex', 'gender_th', 'genderTh'])
    ),
    id_card_address: address,
    photo: normalizePhoto(rawPhoto, readerUrl),
  };
}

async function resolvePhotoToDataUrl(photo: string): Promise<string> {
  if (!photo || photo.startsWith('data:image/')) return photo;
  try {
    const res = await fetch(photo, { signal: AbortSignal.timeout(4000) });
    if (!res.ok) return photo;
    const blob = await res.blob();
    return await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : photo);
      reader.onerror = () => resolve(photo);
      reader.readAsDataURL(blob);
    });
  } catch {
    return photo;
  }
}

export async function readThaiIdCard(readerUrl: string): Promise<ThaiIdCardData> {
  const url = (readerUrl || 'http://localhost:40300/api/thaiid/read').trim();
  let res = await fetch(url, { signal: AbortSignal.timeout(7000) });
  if (res.status === 405) {
    res = await fetch(url, { method: 'POST', signal: AbortSignal.timeout(7000) });
  }
  const json = await res.json().catch(() => null);
  if (!res.ok || !json) {
    const msg = (json && typeof json === 'object' && (json.message || json.error)) || 'READ_FAILED';
    throw new Error(String(msg));
  }
  const parsed = normalizeThaiIdPayload(json, url);
  if (!parsed.fullname && !parsed.id_card_no && !parsed.photo && !parsed.birth_date && !parsed.id_card_address) {
    throw new Error('NO_CARD_DATA');
  }
  if (parsed.photo && !parsed.photo.startsWith('data:image/')) {
    parsed.photo = await resolvePhotoToDataUrl(parsed.photo);
  }
  return parsed;
}
