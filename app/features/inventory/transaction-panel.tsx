import { useState } from "react"

import {
  CursorPager,
  SortableHead,
  useCursorPaging,
} from "~/components/common/list-paging"
import { PeriodFilter, usePeriod } from "~/components/common/period-filter"
import { Label } from "~/components/ui/label"
import { Select } from "~/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { formatDateTime } from "~/features/purchase-order/format"
import { useSelectableWarehouses } from "~/features/purchase-order/hooks"
import { getErrorMessage } from "~/lib/api/error-messages"
import type { TransactionType } from "~/lib/api/inventory"

import { useTransactions } from "./hooks"

const TYPE_LABELS: Record<TransactionType, string> = {
  INBOUND: "입고",
  OUTBOUND: "출고",
  ADJUSTMENT: "조정",
}

export function TransactionPanel() {
  const warehouses = useSelectableWarehouses()
  const [warehouseId, setWarehouseId] = useState("")
  const [type, setType] = useState("")
  const period = usePeriod(30)

  const filters = {
    warehouseId: warehouseId ? Number(warehouseId) : undefined,
    transactionType: (type || undefined) as TransactionType | undefined,
    createdFrom: period.from,
    createdTo: period.to,
  }
  const paging = useCursorPaging(JSON.stringify(filters))
  const query = useTransactions({ ...filters, ...paging.params }, !period.error)
  const items = query.data?.items ?? []
  const cursorInfo = query.data?.cursorInfo
  const sort = cursorInfo?.sort
  const onSort = paging.toggleSort

  const message = query.isLoading
    ? "불러오는 중..."
    : query.isError
      ? getErrorMessage(query.error, "목록을 불러오지 못했습니다.")
      : items.length === 0 && !cursorInfo?.hasPrev
        ? "조건에 맞는 재고 이력이 없습니다."
        : null

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-44">
          <Label htmlFor="tx-warehouse">창고</Label>
          <Select
            id="tx-warehouse"
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
          >
            <option value="">전체</option>
            {warehouses.map((w) => (
              <option key={w.warehouseId} value={w.warehouseId}>
                {w.warehouseName}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-32">
          <Label htmlFor="tx-type">유형</Label>
          <Select
            id="tx-type"
            value={type}
            onChange={(e) => setType(e.target.value)}
          >
            <option value="">전체</option>
            {Object.entries(TYPE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </div>
        <PeriodFilter
          id="tx"
          name="발생일"
          period={period}
          presets={[7, 15, 30]}
        />
      </div>
      {!period.error &&
        (message ? (
          <p
            className={`py-8 text-center text-sm ${query.isError ? "text-destructive" : "text-muted-foreground"}`}
          >
            {message}
          </p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <SortableHead field="createdAt" sort={sort} onSort={onSort}>
                  일시
                </SortableHead>
                <SortableHead
                  field="transactionType"
                  sort={sort}
                  onSort={onSort}
                >
                  유형
                </SortableHead>
                <SortableHead field="skuCode" sort={sort} onSort={onSort}>
                  SKU
                </SortableHead>
                <SortableHead field="sectionCode" sort={sort} onSort={onSort}>
                  구역
                </SortableHead>
                <SortableHead field="lotNumber" sort={sort} onSort={onSort}>
                  로트
                </SortableHead>
                <SortableHead
                  field="quantityDelta"
                  sort={sort}
                  onSort={onSort}
                  className="text-right"
                >
                  증감
                </SortableHead>
                <TableHead className="text-right">변경 전 → 후</TableHead>
                <TableHead>사유</TableHead>
                <TableHead>처리자</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.transactionId}>
                  <TableCell>{formatDateTime(item.createdAt)}</TableCell>
                  <TableCell>{TYPE_LABELS[item.transactionType]}</TableCell>
                  <TableCell className="font-mono text-xs">
                    {item.skuCode}
                  </TableCell>
                  <TableCell>{item.sectionCode}</TableCell>
                  <TableCell>{item.lotNumber}</TableCell>
                  <TableCell className="text-right">
                    {item.quantityDelta > 0 ? "+" : ""}
                    {item.quantityDelta}
                  </TableCell>
                  <TableCell className="text-right">
                    {item.beforeQuantity} → {item.afterQuantity}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.reason ?? "-"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {item.createdByName ?? "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ))}
      {!period.error && !message && cursorInfo && (
        <CursorPager
          cursorInfo={cursorInfo}
          onCursor={paging.setCursor}
          onSize={paging.setSize}
        />
      )}
    </div>
  )
}
