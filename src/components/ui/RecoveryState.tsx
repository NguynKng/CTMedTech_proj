import { Link } from 'react-router-dom'
import { PATHS } from '@/app/router/paths'

interface RecoveryStateProps {
  code?: string
  title: string
  description: string
}

export function RecoveryState({ code = '404', title, description }: RecoveryStateProps) {
  return <main id="main-content" tabIndex={-1} className="recovery-page page-enter">
    <div className="recovery-code" aria-hidden="true">{code}</div>
    <h1>{title}</h1>
    <p>{description}</p>
    <div className="recovery-actions">
      <Link to={PATHS.home} className="button button-primary">Về trang danh sách</Link>
      <Link to={PATHS.upload} className="button button-secondary">Nhập tệp mới</Link>
    </div>
  </main>
}
