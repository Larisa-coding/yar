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
      <section aria-label="Кнопка оплаты Prodamus" className="cover-glass space-y-4 px-5 py-6 text-center">
        <h2 className="pb-1 text-3xl leading-[1.15]">Сказать спасибо</h2>
        {/* PRODAMUS: вставьте свою кнопку в этот блок. Адрес оплаты сюда не подставлен. */}
        <div
          id="prodamus-pay"
          className="mx-auto flex min-h-14 w-full max-w-xs items-center justify-center rounded-full border border-dashed border-[#14241c]/40 px-5 text-center font-medium"
        >
          Кнопка Prodamus
        </div>
      </section>
    </article>
  )
}
