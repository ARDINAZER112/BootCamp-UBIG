export default function PageHeader({ title, subtitle }) {
  return (
    <header className="jumbotron">
      <div className="container">
        <h1 className="display-4">{title}</h1>
        {subtitle && <span className="text-muted">{subtitle}</span>}
      </div>
    </header>
  )
}
