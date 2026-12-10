import { fail, type Result } from "../lib/result"
import { requestPhoneCode } from "./phoneAuth"

export type SmsProvider = {
  isConfigured: () => boolean
  sendVerificationCode: (phone: string) => Promise<Result<null>>
}

export const smsAdapter: SmsProvider = {
  isConfigured: () => false,
  sendVerificationCode: async (phone) => {
    if (phone.trim().length < 5) {
      return fail("validation", "Телефон выглядит неполным. Код не отправляли.")
    }
    return requestPhoneCode(phone)
  }
}
