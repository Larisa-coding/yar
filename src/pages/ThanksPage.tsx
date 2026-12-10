import { usePageTitle } from "../lib/usePageTitle"

export const ThanksPage = () => {
  usePageTitle("Поблагодарить разработчика")
  return (
    <article className="plaque mx-auto max-w-xl space-y-6 p-6 sm:p-8">
      <h1 className="pb-1 text-4xl leading-[1.15] text-pine">Поблагодарить разработчика</h1>
      <p className="text-lg leading-relaxed">
        Она сделала этот сайт бесплатно: для души и для нашего дружного посёлка. Поблагодарить её будет приятно.
      </p>
      <p className="text-lg leading-relaxed">
        Сотрудничество и просто написать:{" "}
        <a
          href="https://t.me/larissa_malio"
          className="font-medium text-spruce underline decoration-spruce/50 underline-offset-4"
          rel="noopener noreferrer"
          target="_blank"
        >
          @larissa_malio
        </a>
      </p>
      <p className="text-lg leading-relaxed">
        Почта:{" "}
        <a className="font-medium text-spruce underline decoration-spruce/50 underline-offset-4" href="mailto:larisamalioris@gmail.com">
          larisamalioris@gmail.com
        </a>
      </p>
      <section aria-label="Поблагодарить" className="cover-glass space-y-4 px-5 py-6 text-center">
        <h2 className="pb-1 text-3xl leading-[1.15]">Сказать спасибо</h2>
        <img
          src="/thanks/ozon-qr.jpg"
          alt="QR-код для благодарности"
          width={600}
          height={600}
          className="mx-auto w-full max-w-64 rounded-2xl bg-white p-2"
        />
        <p className="text-lg leading-relaxed">
          или по телефону{" "}
          <a href="tel:+79136599316" className="font-medium underline decoration-[#14241c]/40 underline-offset-4">
            89136599316
          </a>
        </p>
      </section>
    </article>
  )
}
