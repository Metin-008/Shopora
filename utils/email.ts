const emailPattern = /^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@(gmail\.com|google\.com|icloud\.com)$/i;

export const isValidEmail = (value: string) => emailPattern.test(value.trim());
