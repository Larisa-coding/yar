import { fail, type Result } from "../lib/result"

export type SmsProvider = {
  isConfigured: () => boolean
  sendVerificationCode: (phone: string) => Promise<Result<never>>
}

export const smsAdapter: SmsProvider = {
  isConfigured: () => false,
  sendVerificationCode: async (phone) => {
    if (phone.trim().length < 5) {
      return fail("validation", "Телефон в закрытом поле выглядит неполным. Код не отправляли.")
    }
    return fail(
      "not_configured",
      "SMS-провайдер не подключён. Код не отправлен. Вход — по электронной почте."
    )
  }
}
