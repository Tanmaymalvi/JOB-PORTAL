import crypto from "crypto";
import supabase from "../config/supabase.js";

// POST /api/orders/create
export const createOrder = async (req, res) => {
  try {
    const { serviceId, paymentMethod = "upi" } = req.body;
    const userId = req.user.id;

    const { data: service, error: serviceErr } = await supabase
      .from("services")
      .select("*")
      .eq("id", serviceId)
      .maybeSingle();

    if (serviceErr || !service) {
      return res.status(404).json({ success: false, message: "Service not found" });
    }

    const orderId = crypto.randomUUID();
    const { data: order, error: orderErr } = await supabase
      .from("service_orders")
      .insert({
        id: orderId,
        user_id: userId,
        service_id: serviceId,
        amount: service.price,
        payment_method: paymentMethod,
        payment_status: "pending",
      })
      .select()
      .single();

    if (orderErr) throw orderErr;

    res.status(201).json({
      success: true,
      message: "Order created successfully",
      order: {
        _id: order.id,
        amount: order.amount,
        paymentMethod: order.payment_method,
        paymentStatus: order.payment_status,
        createdAt: order.created_at,
        service: {
          _id: service.id,
          name: service.name,
          price: service.price,
        },
      },
    });
  } catch (error) {
    console.error("Error creating order:", error);
    res.status(500).json({ success: false, message: "Failed to create order" });
  }
};

// POST /api/orders/verify
export const verifyPayment = async (req, res) => {
  try {
    const { orderId, transactionId } = req.body;
    const userId = req.user.id;

    if (!orderId) {
      return res.status(400).json({ success: false, message: "Order ID is required" });
    }

    const { data: order, error: fetchErr } = await supabase
      .from("service_orders")
      .select("*")
      .eq("id", orderId)
      .eq("user_id", userId)
      .maybeSingle();

    if (fetchErr || !order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    const resolvedTxnId = transactionId || `UPI-${crypto.randomBytes(8).toString("hex").toUpperCase()}`;

    const { data: updatedOrder, error: updateErr } = await supabase
      .from("service_orders")
      .update({
        payment_status: "completed",
        transaction_id: resolvedTxnId,
      })
      .eq("id", orderId)
      .select()
      .single();

    if (updateErr) throw updateErr;

    res.status(200).json({
      success: true,
      message: "Payment verified successfully",
      order: {
        _id: updatedOrder.id,
        paymentStatus: updatedOrder.payment_status,
        transactionId: updatedOrder.transaction_id,
        amount: updatedOrder.amount,
      },
    });
  } catch (error) {
    console.error("Error verifying payment:", error);
    res.status(500).json({ success: false, message: "Failed to verify payment" });
  }
};

// GET /api/orders/history
export const getPurchaseHistory = async (req, res) => {
  try {
    const userId = req.user.id;

    const { data: orders, error } = await supabase
      .from("service_orders")
      .select("*, service:services(name, description, price, badge, icon)")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) throw error;

    const mapped = orders.map((order) => ({
      _id: order.id,
      amount: order.amount,
      paymentMethod: order.payment_method,
      paymentStatus: order.payment_status,
      transactionId: order.transaction_id,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      service: order.service,
    }));

    res.status(200).json({
      success: true,
      orders: mapped,
    });
  } catch (error) {
    console.error("Error fetching purchase history:", error);
    res.status(500).json({ success: false, message: "Failed to fetch purchase history" });
  }
};
