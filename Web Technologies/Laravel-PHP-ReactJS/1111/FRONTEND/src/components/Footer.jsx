const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer>
      <div className="container">
        <div className="text-center py-4 text-muted">
          Copyright &copy; {YEAR} - Web Tech ID
        </div>
      </div>
    </footer>
  )
}
