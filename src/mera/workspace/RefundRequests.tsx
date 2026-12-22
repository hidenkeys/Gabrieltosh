import { useMoney } from "../ui/Currency";
import MoneyInput from "../ui/MoneyInput";
import ReasonInput from "../ui/ReasonInput";
import Segmented from "../ui/Segmented";
import BottomSheet from "../ui/BottomSheet";

import { useEffect, useState } from "react";
import { workspaceApi } from "./api";
type Props = {
  panel: { orderId?: string } | null;
  onClose: () => void;
  base: string;
  userId: string;
  orders: any[];
  canRequest: boolean;
  canApprove: boolean;
  disabled: boolean;
  save: (
    path: string,
    method: string,
    body: any,
    message: string,
  ) => Promise<any>;
};
export default function RefundRequests({
  panel,
  onClose,
  base,
  userId,
  orders,
  canRequest,
  canApprove,
  disabled,
  save,
}: Props) {
  const formatMoney = useMoney();
  const [requests, setRequests] = useState<any[]>([]),
    [error, setError] = useState(""),
    [loadError, setLoadError] = useState(""),
    [loading, setLoading] = useState(true),
    [amount, setAmount] = useState(""),
    [reason, setReason] = useState(""),
    [revision, setRevision] = useState(0),
    [pending, setPending] = useState<any>(null);
  const [sending, setSending] = useState(false);
  const [selectedLines, setSelectedLines] = useState<string[]>([]);
  const orderId = panel?.orderId;
  const selectedOrder =
    orderId &&
    orders.find((order) => order.id === orderId && !order.historicalReadOnly);
  const visible = orderId
    ? requests.filter((request) => request.orderId === orderId)
    : requests;
  const close = () => {
    setSelectedLines([]);
    setAmount("");
    setReason("");
    setError("");
    onClose();
  };
  const available = selectedOrder
    ? Math.max(0, (selectedOrder.paid || 0) - (selectedOrder.refunded || 0))
    : 0;
  const refundLines = Array.isArray(selectedOrder?.items)
    ? selectedOrder.items.filter(
        (line: any) =>
          typeof line.orderLineId === "string" &&
          Number.isSafeInteger(line.total) &&
          line.total > 0,
      )
    : [];
  useEffect(() => {
    const controller = new AbortController();
    setRequests([]);
    setLoadError("");
    setLoading(true);
    workspaceApi(base + "/refund-requests", "GET", undefined, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        if (!Array.isArray(result.requests))
          throw new Error("Refund request response is unavailable.");
        setRequests(result.requests);
      })
      .catch((e) => {
        if (!controller.signal.aborted && e.name !== "AbortError")
          setLoadError("Refund requests could not be loaded. Try again.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [base, revision]);
  const send = async (path: string, body: any, message: string) => {
    if (sending || disabled) return;
    setError("");
    setSending(true);
    try {
      await save(path, "POST", body, message);
      setPending(null);
      setAmount("");
      setReason("");
      setSelectedLines([]);
      setRevision((v) => v + 1);
    } catch (e: any) {
      setError(e.message);
      if (!e.status || e.status >= 500)
        setPending({
          path,
          body,
          message,
          reference: pending ? pending.reference : selectedOrder?.reference,
        });
    } finally {
      setSending(false);
    }
  };
  return (
    <BottomSheet
      open={!!panel}
      busy={sending}
      title={
        pending
          ? "Check refund update"
          : orderId
            ? `Refunds · ${selectedOrder?.reference || "Order"}`
            : "Refund requests"
      }
      onClose={close}
    >
      <div className="mw-refund-panel">
        <p>
          Another authorized staff member must review each request. Record a
          refund only after the customer receives the money.
        </p>
        {error && <p role="alert">{error}</p>}
        {loading && <p role="status">Loading refund requests…</p>}
        {loadError && (
          <div role="alert">
            <p>{loadError}</p>
            <button
              type="button"
              className="secondary"
              onClick={() => setRevision((v) => v + 1)}
            >
              Retry loading requests
            </button>
          </div>
        )}
        {pending ? (
          <div className="mw-note">
            <p>
              We couldn’t confirm the refund update
              {pending.reference ? ` for ${pending.reference}` : ""}. Retry the
              original request before making another change.
            </p>
            <button
              disabled={disabled}
              onClick={() =>
                void send(pending.path, pending.body, pending.message)
              }
            >
              Retry original request
            </button>
          </div>
        ) : (
          canRequest &&
          selectedOrder &&
          available > 0 && (
            <form
              className="mw-form"
              onSubmit={(e) => {
                e.preventDefault();
                void send(
                  base + `/orders/${orderId}/refund-requests`,
                  {
                    requestKey: crypto.randomUUID(),
                    amount: Math.round(Number(amount) * 100),
                    reason,
                  },
                  "Refund request submitted for another approver.",
                );
              }}
            >
              <strong className="mw-wide">
                {selectedOrder.displayName && `${selectedOrder.displayName} · `}
                {formatMoney(available)} available to refund
              </strong>
              <MoneyInput
                label="Requested return (₦)"
                required
                min={0.01}
                max={available / 100}
                value={amount}
                onChange={(value) => {
                  setAmount(value);
                  setSelectedLines([]);
                }}
                disabled={disabled}
              />
              <div
                className="mi-quick-values"
                aria-label="Quick return amounts"
              >
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setAmount((available / 100).toFixed(2));
                    setSelectedLines([]);
                  }}
                >
                  Full amount
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setAmount((Math.floor(available / 2) / 100).toFixed(2));
                    setSelectedLines([]);
                  }}
                >
                  Half amount
                </button>
              </div>
              {!!refundLines.length && (
                <fieldset disabled={disabled}>
                  <legend>Choose returned items</legend>
                  <p>
                    Item values exclude order-level charges and discounts.
                    Review the requested amount before submitting.
                  </p>
                  {refundLines.map((line: any) => (
                    <label className="mw-row" key={line.orderLineId}>
                      <input
                        type="checkbox"
                        checked={selectedLines.includes(line.orderLineId)}
                        onChange={(event) => {
                          const chosen = event.target.checked
                            ? [...selectedLines, line.orderLineId]
                            : selectedLines.filter(
                                (id) => id !== line.orderLineId,
                              );
                          setSelectedLines(chosen);
                          setAmount(
                            (
                              refundLines
                                .filter((item: any) =>
                                  chosen.includes(item.orderLineId),
                                )
                                .reduce(
                                  (sum: number, item: any) => sum + item.total,
                                  0,
                                ) / 100
                            ).toFixed(2),
                          );
                        }}
                      />
                      {line.quantity} × {line.name}, {formatMoney(line.total)}
                    </label>
                  ))}
                </fieldset>
              )}
              <ReasonInput
                label="Reason"
                required
                minLength={10}
                maxLength={500}
                value={reason}
                onChange={setReason}
                disabled={disabled}
                presets={[
                  "Wrong item received",
                  "Quality issue",
                  "Overcharged amount",
                  "Duplicate payment",
                  "Service issue",
                ]}
              />
              <button className="primary" disabled={disabled || sending}>
                Submit refund request
              </button>
            </form>
          )
        )}
        {!pending &&
          visible.map((request) => (
            <Request
              key={request.id + request.version}
              request={request}
              orderReference={
                !orderId &&
                orders.find((order) => order.id === request.orderId)?.reference
              }
              base={base}
              canReview={
                canApprove &&
                request.requestedBy !== userId &&
                request.status === "pending"
              }
              disabled={disabled || sending}
              send={send}
            />
          ))}
        {!pending && !loading && !loadError && !visible.length && (
          <p>No refund requests to show.</p>
        )}
      </div>
    </BottomSheet>
  );
}
function Request({
  request,
  orderReference,
  base,
  canReview,
  disabled,
  send,
}: any) {
  const formatMoney = useMoney();
  const [reason, setReason] = useState(""),
    [method, setMethod] = useState(""),
    [reference, setReference] = useState(""),
    [confirmed, setConfirmed] = useState(false);
  return (
    <article>
      {orderReference && <strong>{orderReference}</strong>}
      <h3>
        {request.requestedByName || "Staff"}, {formatMoney(request.amount)}
      </h3>
      <p>
        {request.status} · {request.reason}
      </p>
      {canReview && (
        <>
          <ReasonInput
            label="Review reason"
            minLength={10}
            maxLength={500}
            value={reason}
            onChange={setReason}
            disabled={disabled}
            presets={[
              "Wrong item received",
              "Quality issue",
              "Overcharged amount",
              "Duplicate payment",
              "Service issue",
              "Request could not be verified",
            ]}
          />
          <button
            disabled={disabled || reason.trim().length < 10}
            onClick={() =>
              void send(
                base + `/refund-requests/${request.id}/reject`,
                { version: request.version, reason },
                "Refund request rejected.",
              )
            }
          >
            Reject request
          </button>
          <Segmented
            label="Refund method"
            value={method}
            onChange={setMethod}
            disabled={disabled}
            options={[
              { value: "cash", label: "Cash" },
              { value: "external_pos", label: "External POS" },
              { value: "external_transfer", label: "External transfer" },
            ]}
          />
          <label>
            Return reference
            <input
              value={reference}
              maxLength={200}
              onChange={(e) => setReference(e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
            />
            Money has already been returned; record it now
          </label>
          <button
            disabled={
              disabled ||
              !confirmed ||
              !method ||
              reason.trim().length < 10 ||
              (method === "external_transfer" && !reference.trim())
            }
            onClick={() =>
              void send(
                base + `/orders/${request.orderId}/refunds`,
                {
                  requestKey: crypto.randomUUID(),
                  refundRequestId: request.id,
                  amount: request.amount,
                  method,
                  reference,
                  reason,
                },
                "Completed manual return recorded against request.",
              )
            }
          >
            Record completed return
          </button>
        </>
      )}
    </article>
  );
}
