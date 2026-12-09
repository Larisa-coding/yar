import { Component, type ReactNode } from "react"
import { Button } from "./Button"

type Props = { children: ReactNode }
type State = { error: Error | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error(error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="mx-auto max-w-xl px-4 py-10">
        <h1 className="text-3xl font-extrabold text-spruce">Страница споткнулась</h1>
        <p className="mt-3 text-lg">Обновите её. Из-за этой ошибки ничего не опубликовано.</p>
        <Button className="mt-5" onClick={() => window.location.reload()}>
          Обновить
        </Button>
      </div>
    )
  }
}
