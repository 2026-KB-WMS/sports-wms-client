import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"

import * as outboundApi from "~/lib/api/outbound"
import { useCurrentUser } from "~/lib/current-user"

/**
 * 출고·재고 할당 TanStack Query 훅. 쿼리 키는 ["outbound", 리소스, 조건] 형태로 통일한다.
 * 할당·출고 처리는 재고·구역 사용량·지점 발주 수량·상태에 영향을 주므로 관련 캐시를 함께 무효화한다.
 */

export function useAllocations(
  params?: Parameters<typeof outboundApi.getAllocations>[0],
  enabled = true
) {
  return useQuery({
    queryKey: ["outbound", "allocations", params],
    queryFn: () => outboundApi.getAllocations(params),
    enabled,
    // 페이지·정렬을 바꿀 때 목록이 로딩 문구로 바뀌어 스크롤이 위로 튀지 않도록 이전 데이터를 유지한다.
    placeholderData: keepPreviousData,
  })
}

export function useOutbounds(
  params?: Parameters<typeof outboundApi.getOutbounds>[0],
  enabled = true
) {
  return useQuery({
    queryKey: ["outbound", "list", params],
    queryFn: () => outboundApi.getOutbounds(params),
    enabled,
    // 페이지·정렬을 바꿀 때 목록이 로딩 문구로 바뀌어 스크롤이 위로 튀지 않도록 이전 데이터를 유지한다.
    placeholderData: keepPreviousData,
  })
}

export function useOutboundDetails(outboundId: number | null) {
  return useQuery({
    queryKey: ["outbound", "details", outboundId],
    queryFn: () => outboundApi.getOutboundDetails(outboundId as number),
    enabled: outboundId != null,
  })
}

function useInvalidateFulfillment() {
  const queryClient = useQueryClient()
  // 409(이미 전이됨 등)여도 최신 상태를 다시 읽을 수 있게 onSettled에서 쓴다.
  return () => {
    queryClient.invalidateQueries({ queryKey: ["outbound"] })
    queryClient.invalidateQueries({ queryKey: ["store-order"] })
    queryClient.invalidateQueries({ queryKey: ["inventory"] })
    queryClient.invalidateQueries({ queryKey: ["warehouse", "sections"] })
  }
}

export function useAllocateStoreOrder() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: ({
      storeOrderId,
      skuIds,
    }: {
      storeOrderId: number
      skuIds?: number[]
    }) => outboundApi.allocateStoreOrder(storeOrderId, skuIds),
    onSettled: invalidate,
  })
}

export function useReleaseAllocation() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: ({
      allocationId,
      reason,
    }: {
      allocationId: number
      reason: string
    }) => outboundApi.releaseAllocation(allocationId, reason),
    onSettled: invalidate,
  })
}

export function useCreateOutbound() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: (body: Parameters<typeof outboundApi.createOutbound>[0]) =>
      outboundApi.createOutbound(body),
    onSettled: invalidate,
  })
}

export function useStartPicking() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: (outboundId: number) => outboundApi.startPicking(outboundId),
    onSettled: invalidate,
  })
}

export function useCompletePicking() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: ({
      outboundId,
      lines,
    }: {
      outboundId: number
      lines: outboundApi.PickedLineInput[]
    }) => outboundApi.completePicking(outboundId, lines),
    onSettled: invalidate,
  })
}

export function useShipOutbound() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: (outboundId: number) => outboundApi.shipOutbound(outboundId),
    onSettled: invalidate,
  })
}

export function useDeliverOutbound() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: (outboundId: number) => outboundApi.deliverOutbound(outboundId),
    onSettled: invalidate,
  })
}

export function useCancelOutbound() {
  const invalidate = useInvalidateFulfillment()
  return useMutation({
    mutationFn: ({
      outboundId,
      reason,
    }: {
      outboundId: number
      reason: string
    }) => outboundApi.cancelOutbound(outboundId, reason),
    onSettled: invalidate,
  })
}
