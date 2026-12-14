import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import * as purchaseOrderApi from "~/lib/api/purchase-order"
import * as warehouseApi from "~/lib/api/warehouse"
import { useCurrentUser } from "~/lib/current-user"

/**
 * 창고 발주 도메인 TanStack Query 훅.
 * 쿼리 키는 ["purchase-order", 리소스, 조건] 형태로 통일한다.
 */

export function usePurchaseOrders(
  params?: Parameters<typeof purchaseOrderApi.getPurchaseOrders>[0],
  enabled = true
) {
  return useQuery({
    queryKey: ["purchase-order", "list", params],
    queryFn: () => purchaseOrderApi.getPurchaseOrders(params),
    enabled,
    // 페이지·정렬을 바꿀 때 목록이 로딩 문구로 바뀌어 스크롤이 위로 튀지 않도록 이전 데이터를 유지한다.
    placeholderData: keepPreviousData,
  })
}

export function usePurchaseOrder(purchaseOrderId: number | null) {
  return useQuery({
    queryKey: ["purchase-order", "detail", purchaseOrderId],
    queryFn: () => purchaseOrderApi.getPurchaseOrder(purchaseOrderId as number),
    enabled: purchaseOrderId != null,
  })
}

export function usePurchaseOrderLines(purchaseOrderId: number | null) {
  return useQuery({
    queryKey: ["purchase-order", "lines", purchaseOrderId],
    queryFn: () =>
      purchaseOrderApi.getPurchaseOrderDetails(purchaseOrderId as number),
    enabled: purchaseOrderId != null,
  })
}

/**
 * 발주 화면에서 고를 수 있는 창고.
 * 본사 관리자는 전체, 창고 관리자는 본인 담당 창고만(타 창고는 서버가 403).
 */
export function useSelectableWarehouses(enabled = true) {
  const { role } = useCurrentUser()
  const isManager = role === "WAREHOUSE_MANAGER"

  const all = useQuery({
    queryKey: ["warehouse", "warehouses", { isActive: true }],
    queryFn: () => warehouseApi.getWarehouses({ isActive: true }),
    enabled: enabled && !isManager,
  })
  const mine = useQuery({
    queryKey: ["warehouse", "my"],
    queryFn: () => warehouseApi.getMyWarehouses(),
    enabled: enabled && isManager,
  })

  const items = (isManager ? mine.data?.items : all.data?.items) ?? []
  return items.map((w) => ({
    warehouseId: w.warehouseId,
    warehouseName: w.warehouseName,
  }))
}

export function useCreatePurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (
      body: Parameters<typeof purchaseOrderApi.createPurchaseOrder>[0]
    ) => purchaseOrderApi.createPurchaseOrder(body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-order"] })
    },
  })
}

export function useConfirmPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchaseOrderId,
      lines,
    }: {
      purchaseOrderId: number
      lines?: { purchaseOrderLineId: number; supplierId: number }[]
    }) =>
      purchaseOrderApi.confirmPurchaseOrder(
        purchaseOrderId,
        lines ? { lines } : undefined
      ),
    // 409(이미 전이됨 등)여도 최신 상태를 다시 읽는다. 확정하면 공급처 발주서가 생긴다.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-order"] })
      queryClient.invalidateQueries({ queryKey: ["supplier-order"] })
    },
  })
}

export function useRejectPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchaseOrderId,
      reason,
    }: {
      purchaseOrderId: number
      reason: string
    }) => purchaseOrderApi.rejectPurchaseOrder(purchaseOrderId, reason),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-order"] })
    },
  })
}

export function useCancelPurchaseOrder() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      purchaseOrderId,
      reason,
    }: {
      purchaseOrderId: number
      reason?: string
    }) =>
      purchaseOrderApi.cancelPurchaseOrder(
        purchaseOrderId,
        reason ? { reason } : undefined
      ),
    // 확정된 요청을 취소하면 공급처 발주서도 함께 취소된다.
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["purchase-order"] })
      queryClient.invalidateQueries({ queryKey: ["supplier-order"] })
    },
  })
}
