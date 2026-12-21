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

const pickStr = (obj: Record<string, unknown>, keys: string[]): string => {
  for (const k of keys) {
    const v = obj[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
};

const formatBirthDate = (raw: string): string => {
  if (!raw) return '';
  // Handle YYYYMMDD (e.g. 25320815 or 19890815) -> DD/MM/YYYY
  const compact = raw.replace(/\D/g, '');
  if (compact.length === 8) {
    return `${compact.slice(6, 8)}/${compact.slice(4, 6)}/${compact.slice(0, 4)}`;
  }
  return raw;
};

const normalizeGender = (raw: string): string => {
  const g = raw.trim().toLowerCase();
  if (!g) return '';
  if (g === '1' || g === 'm' || g === 'male' || g === 'ชาย') return 'ชาย';
  if (g === '2' || g === 'f' || g === 'female' || g === 'หญิง') return 'หญิง';
  return raw.trim();
};

const normalizePhoto = (raw: string): string => {
  const s = raw.trim();
  if (!s) return '';
  if (s.startsWith('data:image/')) return s;
  return `data:image/jpeg;base64,${s.replace(/\s+/g, '')}`;
};

export function normalizeThaiIdPayload(json: unknown): ThaiIdCardData {
  const root = (json && typeof json === 'object' ? json : {}) as Record<string, unknown>;
  const data = (
    root.data && typeof root.data === 'object'
      ? root.data
      : root.result && typeof root.result === 'object'
      ? root.result
      : root
  ) as Record<string, unknown>;

  const prefix = pickStr(data, ['thPrefix', 'prefix_th', 'title_th', 'PrefixNameTh', 'title']);
  const first = pickStr(data, ['thFirstName', 'firstNameTh', 'first_name_th', 'FirstNameTh', 'firstName']);
  const last = pickStr(data, ['thLastName', 'lastNameTh', 'last_name_th', 'LastNameTh', 'lastName']);
  const combinedName = [prefix, first, last].filter(Boolean).join(' ').trim();
  const fullname =
    pickStr(data, ['fullname', 'fullName', 'thName', 'th_fullname', 'name_th', 'FullNameTh', 'name']) ||
    combinedName;

  const addrParts = [
    pickStr(data, ['houseNo', 'HouseNo']),
    pickStr(data, ['moo', 'Moo']),
    pickStr(data, ['soi', 'Soi']),
    pickStr(data, ['road', 'Road']),
    pickStr(data, ['tumbol', 'subdistrict', 'Subdistrict', 'Tambol']),
    pickStr(data, ['amphur', 'district', 'District', 'Amphoe']),
    pickStr(data, ['province', 'Province']),
  ].filter(Boolean);

  const address =
    pickStr(data, ['address', 'fullAddress', 'Address', 'addr', 'id_card_address']) || addrParts.join(' ');

  return {
    fullname,
    id_card_no: pickStr(data, ['cid', 'id_card', 'idCard', 'id_card_no', 'citizenId', 'CitizenNo', 'idNo', 'nationalId']),
    birth_date: formatBirthDate(pickStr(data, ['birth_date', 'birthDate', 'dob', 'dateOfBirth', 'BirthDate'])),
    gender: normalizeGender(pickStr(data, ['gender', 'sex', 'Gender', 'Sex'])),
    id_card_address: address,
    photo: normalizePhoto(pickStr(data, ['photo', 'image', 'picture', 'portrait', 'Photo', 'base64', 'photoBase64'])),
  };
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
  const parsed = normalizeThaiIdPayload(json);
  if (!parsed.fullname && !parsed.id_card_no) {
    throw new Error('NO_CARD_DATA');
  }
  return parsed;
}
