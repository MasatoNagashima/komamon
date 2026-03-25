import { useEffect, useState } from 'react'

interface Props {
  onCancel: () => void
}

export function MatchmakingPage({ onCancel }: Props) {
  const [dots, setDots] = useState('.')
  const [timeLeft, setTimeLeft] = useState(10)

  useEffect(() => {
    // Animated dots for loading indicator
    const dotInterval = setInterval(() => {
      setDots((prev) => (prev.length >= 3 ? '.' : prev + '.'))
    }, 500)

    // Timeout countdown
    const countdownInterval = setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1))
    }, 1000)

    return () => {
      clearInterval(dotInterval)
      clearInterval(countdownInterval)
    }
  }, [])

  return (
    <div className="lobby">
      <h1 className="lobby-title">駒モン</h1>
      <div className="waiting-box">
        <p>オンライン対戦</p>
        <div className="waiting-spinner">
          🔍 対戦相手を探しています{dots}
        </div>
        <p className="waiting-hint">
          {timeLeft > 0
            ? `マッチングまで残り ${timeLeft} 秒`
            : '相手が見つかりませんでした'}
        </p>
        {timeLeft > 0 && (
          <p className="waiting-hint" style={{ fontSize: '0.85em', marginTop: '0.5rem' }}>
            マッチングしない場合は CPU 対戦に切り替わります
          </p>
        )}
        <button className="btn-secondary" onClick={onCancel}>
          キャンセル
        </button>
      </div>
    </div>
  )
}
