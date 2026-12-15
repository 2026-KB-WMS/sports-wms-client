/**
 * 목록 조회 기간 계산. 시간 기록 목록은 서버가 기간을 필수로 받는다(wms-server docs/api/conventions.md, #394).
 * 값은 `<input>` 형식(일 `YYYY-MM-DD`, 월 `YYYY-MM`, 시간 `YYYY-MM-DDTHH:00`)이고 시각은 KST 로컬이다.
 */

export type PeriodUnit = "day" | "month" | "hour"

export interface Period {
  unit: PeriodUnit
  from: string
  to: string
}

const pad = (n: number) => String(n).padStart(2, "0")

const toDay = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** 오늘을 포함한 최근 N일. */
export function recentDays(days: number, today = new Date()): Period {
  const from = new Date(today)
  from.setDate(from.getDate() - (days - 1))
  return { unit: "day", from: toDay(from), to: toDay(today) }
}

export const recentWeek = (today = new Date()) => recentDays(7, today)

export function periodStart({ unit, from }: Period) {
  if (!from) return undefined
  if (unit === "month") return `${from}-01T00:00:00`
  if (unit === "hour") return `${from.slice(0, 13)}:00:00`
  return `${from}T00:00:00`
}

export function periodEnd({ unit, to }: Period) {
  if (!to) return undefined
  if (unit === "month") {
    const [year, month] = to.split("-").map(Number)
    return `${to}-${pad(new Date(year, month, 0).getDate())}T23:59:59`
  }
  if (unit === "hour") return `${to.slice(0, 13)}:59:59`
  return `${to}T23:59:59`
}

/** 단위를 바꿔도 고른 범위를 유지한다. */
export function changeUnit(period: Period, unit: PeriodUnit): Period {
  const length = { day: 10, month: 7, hour: 13 }[unit]
  const convert = (value: string | undefined) => {
    if (!value) return ""
    return value.slice(0, length) + (unit === "hour" ? ":00" : "")
  }
  return {
    unit,
    from: convert(periodStart(period)),
    to: convert(periodEnd(period)),
  }
}

/**
 * 보낼 수 없는 기간이면 안내 문구, 아니면 null. 상한은 달력 날짜 수(시작일·종료일 포함)다.
 * `exempt`(서버가 기간 없이 허용하는 조건)면 비워도 되고 상한을 보지 않는다.
 */
export function periodError(period: Period, maxDays: number, exempt: boolean) {
  const start = periodStart(period)
  const end = periodEnd(period)
  if (start && end && start > end) return "시작이 종료보다 늦습니다."
  if (exempt) return null
  if (!start || !end) return "시작과 종료를 모두 선택해 주세요."
  const days =
    (Date.parse(end.slice(0, 10)) - Date.parse(start.slice(0, 10))) / 86_400_000
  return days + 1 > maxDays
    ? `기간은 최대 ${maxDays}일까지 선택할 수 있습니다.`
    : null
}
