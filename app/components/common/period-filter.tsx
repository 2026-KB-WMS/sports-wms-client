import { useState } from "react"

import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Select } from "~/components/ui/select"
import {
  changeUnit,
  periodEnd,
  periodError,
  periodStart,
  recentDays,
  recentWeek,
  type Period,
  type PeriodUnit,
} from "~/lib/period"

const UNITS: { value: PeriodUnit; label: string; input: string }[] = [
  { value: "day", label: "일", input: "date" },
  { value: "month", label: "월", input: "month" },
  { value: "hour", label: "시간", input: "datetime-local" },
]

/**
 * 조회 기간 상태. 고르기 전에는 최근 7일이고, `exempt`면 고르기 전에 기간을 보내지 않는다
 * (진행 중 건이 오래됐어도 목록에 남아야 대시보드 건수와 맞는다).
 */
export function usePeriod(maxDays: number, exempt = false) {
  const [picked, setPicked] = useState<Period | null>(null)
  const value =
    picked ??
    (exempt ? { unit: "day" as const, from: "", to: "" } : recentWeek())
  const error = periodError(value, maxDays, exempt)
  return {
    value,
    maxDays,
    exempt,
    error,
    from: periodStart(value),
    to: periodEnd(value),
    set: setPicked,
    reset: () => setPicked(null),
  }
}

/** 필터 줄에 그대로 끼워 넣는 단위 선택 + 시작·끝 입력. `name`은 "도착일"처럼 기준 시각 이름이다. */
export function PeriodFilter({
  id,
  name,
  period,
  presets,
}: {
  id: string
  name: string
  period: ReturnType<typeof usePeriod>
  /** 최근 N일 바로가기(일). 없으면 최근 7일(또는 기간 해제) 버튼 하나만 둔다. */
  presets?: number[]
}) {
  const { value, maxDays, exempt, error, set, reset } = period
  // 상한이 한 달보다 짧으면 월 단위는 고를 수 없다.
  const units = UNITS.filter((u) => u.value !== "month" || maxDays >= 31)
  const type = UNITS.find((u) => u.value === value.unit)!.input

  return (
    <>
      <div className="w-20">
        <Label htmlFor={`${id}-unit`}>단위</Label>
        <Select
          id={`${id}-unit`}
          value={value.unit}
          onChange={(e) => set(changeUnit(value, e.target.value as PeriodUnit))}
        >
          {units.map((u) => (
            <option key={u.value} value={u.value}>
              {u.label}
            </option>
          ))}
        </Select>
      </div>
      {(["from", "to"] as const).map((side) => (
        <div key={side}>
          <Label htmlFor={`${id}-${side}`}>
            {name} ({side === "from" ? "시작" : "끝"})
          </Label>
          <Input
            id={`${id}-${side}`}
            type={type}
            step={value.unit === "hour" ? 3600 : undefined}
            value={value[side]}
            onChange={(e) => set({ ...value, [side]: e.target.value })}
          />
        </div>
      ))}
      {presets ? (
        <div className="flex gap-2">
          {presets.map((days) => (
            <Button
              key={days}
              variant="outline"
              size="sm"
              onClick={() => set(recentDays(days))}
            >
              최근 {days}일
            </Button>
          ))}
        </div>
      ) : (
        <Button variant="outline" size="sm" onClick={reset}>
          {exempt ? "기간 해제" : "최근 7일"}
        </Button>
      )}
      {error ? (
        <p role="alert" className="w-full text-sm text-destructive">
          {error}
        </p>
      ) : (
        <p className="w-full text-xs text-muted-foreground">
          {exempt
            ? "이 조건은 기간 없이 전체를 조회합니다. 기간을 고르면 좁혀 봅니다."
            : `최대 ${maxDays}일까지 조회할 수 있습니다.`}
        </p>
      )}
    </>
  )
}
