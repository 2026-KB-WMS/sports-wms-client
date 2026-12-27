import { useEffect, useState } from "react"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { useSkus } from "~/features/product/hooks"
import { getErrorMessage } from "~/lib/api/error-messages"
import type { ProductSkuListItem } from "~/lib/api/product"

/** SKU를 검색해 하나를 고르는 모달. 목록의 SKU를 누르면 고르고 닫는다. */
export function SkuSearchDialog({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSelect: (sku: ProductSkuListItem) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>SKU 선택</DialogTitle>
        </DialogHeader>
        {/* 열릴 때마다 새로 마운트되어 검색어가 초기화되고, 닫혀 있으면 조회하지 않는다. */}
        {open && (
          <SkuSearch
            onSelect={(sku) => {
              onSelect(sku)
              onOpenChange(false)
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

function SkuSearch({
  onSelect,
}: {
  onSelect: (sku: ProductSkuListItem) => void
}) {
  const [input, setInput] = useState("")
  const [keyword, setKeyword] = useState("")
  // 입력이 멈춘 뒤에만 검색한다.
  useEffect(() => {
    const timer = setTimeout(() => setKeyword(input.trim()), 300)
    return () => clearTimeout(timer)
  }, [input])

  // 지난 이력을 찾는 필터라 비활성 SKU도 후보에 넣는다.
  const query = useSkus({ keyword: keyword || undefined, size: 50 })
  const skus = query.data?.items ?? []
  const message = query.isLoading
    ? "불러오는 중..."
    : query.isError
      ? getErrorMessage(query.error, "SKU를 불러오지 못했습니다.")
      : skus.length === 0
        ? "검색 결과가 없습니다."
        : null

  return (
    <>
      <Input
        autoFocus
        aria-label="SKU 검색"
        placeholder="SKU명·코드"
        value={input}
        onChange={(e) => setInput(e.target.value)}
      />
      <div className="h-80 overflow-y-auto border">
        {message ? (
          <p
            className={`py-8 text-center ${query.isError ? "text-destructive" : "text-muted-foreground"}`}
          >
            {message}
          </p>
        ) : (
          <ul className="divide-y">
            {skus.map((s) => (
              <li key={s.skuId}>
                <button
                  type="button"
                  className="w-full px-3 py-2 text-left outline-none hover:bg-muted focus-visible:bg-muted"
                  onClick={() => onSelect(s)}
                >
                  <span className="block font-mono text-xs text-muted-foreground">
                    {s.skuCode}
                  </span>
                  {s.skuName}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {query.data?.cursorInfo.hasNext && (
        <p className="text-xs text-muted-foreground">
          SKU가 많아 일부만 표시됩니다. 검색어로 좁혀 주세요.
        </p>
      )}
    </>
  )
}
