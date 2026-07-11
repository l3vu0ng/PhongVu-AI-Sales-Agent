"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Grid } from "@astryxdesign/core/Grid";
import { Stack } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { OrderConfirmation, PaymentMethod } from "@/core/types";
import { ErrorState } from "@/components/ui/StateViews";
import { formatDate, formatVnd } from "@/infrastructues/format";

const paymentMethodLabels: Record<PaymentMethod, string> = {
  card: "Card",
  bank_transfer: "Bank transfer",
  cod: "Cash on delivery",
};

export function SuccessReceipt() {
  const orderId = useSearchParams().get("orderId");
  const [data, setData] = useState<OrderConfirmation | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!orderId) return;
    fetch(`/api/orders/${orderId}/confirmation`)
      .then(async (response) => {
        if (!response.ok) throw new Error("Unable to load order details");
        return (await response.json()) as OrderConfirmation;
      })
      .then(setData)
      .catch((fetchError: Error) => setError(fetchError.message));
  }, [orderId]);

  if (!orderId) return <ErrorState message="Missing order id" />;
  if (error) return <ErrorState message={error} />;
  if (!data) {
    return (
      <Card className="state-panel" padding={5}>
        <Text as="h1" type="large">
          Loading receipt
        </Text>
      </Card>
    );
  }

  const paymentStatus = data.payment?.status ?? data.order.status;
  const transactionId = data.payment?.transactionId ?? "Pending";
  const paymentMethod = data.payment?.provider
    ? paymentMethodLabels[data.payment.provider]
    : "Pending";

  return (
    <section className="success-page pv-container">
      <Card padding={6}>
        <Stack gap={4}>
          <div className="receipt-hero-top">
            <Badge label="Payment successful" variant="success" />
            <Badge
              label={paymentStatus.toUpperCase()}
              variant={paymentStatus === "paid" ? "success" : "warning"}
            />
          </div>
          <div className="receipt-hero-copy">
            <Text as="h1" type="display-2">
              Order confirmed
            </Text>
            <Text color="secondary">
              Thank you. Your Phong Vu order is recorded and ready for the next
              step.
            </Text>
          </div>
          <div className="receipt-total-band">
            <div className="receipt-order-id">
              <Text color="secondary" type="supporting">
                Order ID
              </Text>
              <Text type="large">{data.order.id}</Text>
            </div>
            <div className="receipt-total-amount">
              <Text color="secondary" type="supporting">
                Total paid
              </Text>
              <Text className="price-accent" type="display-3">
                {formatVnd(data.order.subtotal)}
              </Text>
            </div>
          </div>
        </Stack>
      </Card>

      <Grid columns={{ minWidth: 260 }} gap={4}>
        <InfoCard
          title="Order"
          rows={[
            ["Created", formatDate(data.order.createdAt)],
            ["Order status", data.order.status],
            ["Items", String(data.items.length)],
          ]}
        />
        <InfoCard
          title="Payment"
          rows={[
            ["Method", paymentMethod],
            ["Status", paymentStatus],
            ["Transaction ID", transactionId],
          ]}
        />
        <InfoCard
          title="Customer"
          rows={[
            ["Name", data.order.customerName],
            ["Phone", data.order.customerPhone ?? "Not provided"],
            ["Email", data.order.customerEmail ?? "Not provided"],
          ]}
        />
        <Card padding={4}>
          <Stack gap={3}>
            <Text as="h2" type="large">
              Shipping
            </Text>
            <Text color="secondary">{data.order.shippingAddress}</Text>
          </Stack>
        </Card>
      </Grid>

      <Card padding={5}>
        <Stack gap={4}>
          <Text as="h2" type="large">
            Items
          </Text>
          {data.items.map((item) => (
            <div className="receipt-item-row" key={item.id}>
              <div className="receipt-item-main">
                <Text weight="semibold">{item.productSnapshot.name}</Text>
                <Text color="secondary" type="supporting">
                  SKU: {item.productSnapshot.sku} | Qty {item.quantity}
                </Text>
              </div>
              <Text weight="semibold">
                {formatVnd(item.unitPrice * item.quantity)}
              </Text>
            </div>
          ))}
          <div className="receipt-grand-total">
            <Text color="secondary">Total paid</Text>
            <Text className="price-accent" type="large">
              {formatVnd(data.order.subtotal)}
            </Text>
          </div>
        </Stack>
      </Card>

      <Card padding={4}>
        <Stack direction="horizontal" gap={3} wrap="wrap">
          <Button
            href="/products"
            label="Continue shopping"
            variant="primary"
          />
          <Button href="/cart" label="Cart support" variant="secondary" />
        </Stack>
      </Card>
    </section>
  );
}

function InfoCard({ title, rows }: { title: string; rows: string[][] }) {
  return (
    <Card padding={4}>
      <Stack gap={3}>
        <Text as="h2" type="large">
          {title}
        </Text>
        {rows.map(([label, value]) => (
          <div className="receipt-fact" key={label}>
            <Text color="secondary" type="supporting">
              {label}
            </Text>
            <Text weight="semibold">{value}</Text>
          </div>
        ))}
      </Stack>
    </Card>
  );
}
