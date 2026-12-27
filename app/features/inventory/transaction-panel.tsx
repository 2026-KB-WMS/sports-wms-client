import { useState } from "react"
import { Search, X } from "lucide-react"

import {
  CursorPager,
  SortableHead,
  useCursorPaging,
} from "~/components/common/list-paging"
import { PeriodFilter, usePeriod } from "~/components/common/period-filter"
import { Button } from "~/components/ui/button"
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
import { useSectionsByWarehouse } from "~/features/warehouse/hooks"
import { getErrorMessage } from "~/lib/api/error-messages"
import type { TransactionType } from "~/lib/api/inventory"

import { useTransactions } from "./hooks"
import { SkuSearchDialog } from "./sku-search-dialog"

const TYPE_LABELS: Record<TransactionType, string> = {
  INBOUND: "입고",
  OUTBOUND: "출고",
  ADJUSTMENT: "조정",
}

export function TransactionPanel() {
  const warehouses = useSelectableWarehouses()
  const [warehouseId, setWarehouseId] = useState("")
  const [sectionId, setSectionId] = useState("")
  const [type, setType] = useState("")
  const [sku, setSku] = useState<{ skuId: number; skuCode: string } | null>(
    null
  )
  const [skuOpen, setSkuOpen] = useState(false)
  const period = usePeriod(30)

  const sections = useSectionsByWarehouse(
    warehouseId ? Number(warehouseId) : null
  )

  const filters = {
    warehouseId: warehouseId ? Number(warehouseId) : undefined,
    sectionId: sectionId ? Number(sectionId) : undefined,
    skuId: sku?.skuId,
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
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <div className="w-44">
          <Label htmlFor="tx-warehouse">창고</Label>
          <Select
            id="tx-warehouse"
            value={warehouseId}
            onChange={(e) => {
              setWarehouseId(e.target.value)
              setSectionId("")
            }}
          >
            <option value="">전체</option>
            {warehouses.map((w) => (
              <option key={w.warehouseId} value={w.warehouseId}>
                {w.warehouseName}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-44">
          <Label htmlFor="tx-section">구역</Label>
          <Select
            id="tx-section"
            value={sectionId}
            disabled={!warehouseId}
            onChange={(e) => setSectionId(e.target.value)}
          >
            <option value="">전체</option>
            {(sections.data?.items ?? []).map((s) => (
              <option key={s.sectionId} value={s.sectionId}>
                {s.sectionCode} · {s.sectionName}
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
        <div className="w-56">
          <Label htmlFor="tx-sku">SKU</Label>
          {/* 옆의 Select와 같은 밑줄 칸으로 보이게 한다. */}
          <div className="flex h-10 items-center border-b border-input text-sm focus-within:border-ring">
            <button
              id="tx-sku"
              type="button"
              aria-haspopup="dialog"
              className="flex h-full min-w-0 flex-1 items-center justify-between gap-2 text-left outline-none"
              onClick={() => setSkuOpen(true)}
            >
              <span className="truncate">{sku?.skuCode ?? "전체"}</span>
              {!sku && (
                <Search className="size-3.5 shrink-0 text-muted-foreground" />
              )}
            </button>
            {sku && (
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label="SKU 필터 해제"
                onClick={() => setSku(null)}
              >
                <X />
              </Button>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <PeriodFilter
          id="tx"
          name="발생일"
          period={period}
          presets={[7, 15, 30]}
        />
      </div>
      <SkuSearchDialog
        open={skuOpen}
        onOpenChange={setSkuOpen}
        onSelect={setSku}
      />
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
                <TableHead>유형</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>구역</TableHead>
                <TableHead>로트</TableHead>
                <TableHead className="text-right">증감</TableHead>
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
