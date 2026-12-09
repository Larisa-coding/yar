import { fcmConfigured } from "../lib/env"

export const fcmStatus = () => {
  if (!fcmConfigured) {
    return {
      armed: false,
      message: "Firebase не подключён. Сообщения через FCM не отправляются."
    }
  }
  return {
    armed: false,
    message:
      "Публичные поля Firebase заполнены, но браузер рассылку не делает. Без серверного ключа функция молчит и не сообщает, что сообщения ушли."
  }
}
