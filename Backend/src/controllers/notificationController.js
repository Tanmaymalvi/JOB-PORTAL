import crypto from "crypto";
import supabase from "../config/supabase.js";

export const createNotification = async (req, res) => {
  try {
    const { userId, type, title, message, relatedId } = req.body;
    const id = crypto.randomUUID();

    const { data: notification, error } = await supabase
      .from("notifications")
      .insert({
        id,
        user_id: userId,
        type,
        title,
        message,
        related_id: relatedId,
        is_read: false,
      })
      .select()
      .single();

    if (error) throw error;

    const mapped = {
      ...notification,
      _id: notification.id,
      userId: notification.user_id,
      relatedId: notification.related_id,
      isRead: notification.is_read,
      createdAt: notification.created_at,
      updatedAt: notification.updated_at,
    };

    res.status(201).json({ message: "Notification created", notification: mapped });
  } catch (error) {
    console.error("Error creating notification:", error);
    res.status(500).json({ message: "Failed to create notification" });
  }
};

export const getNotifications = async (req, res) => {
  try {
    const { userId } = req.params;

    const { data: notifications, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) throw error;

    const mapped = notifications.map((n) => ({
      ...n,
      _id: n.id,
      userId: n.user_id,
      relatedId: n.related_id,
      isRead: n.is_read,
      createdAt: n.created_at,
      updatedAt: n.updated_at,
    }));

    res.status(200).json({ notifications: mapped });
  } catch (error) {
    console.error("Error fetching notifications:", error);
    res.status(500).json({ message: "Failed to fetch notifications" });
  }
};

export const markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const { data: notification, error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", notificationId)
      .select()
      .maybeSingle();

    if (error) throw error;

    const mapped = {
      ...notification,
      _id: notification.id,
      userId: notification.user_id,
      relatedId: notification.related_id,
      isRead: notification.is_read,
      createdAt: notification.created_at,
      updatedAt: notification.updated_at,
    };

    res.status(200).json({ message: "Notification marked as read", notification: mapped });
  } catch (error) {
    console.error("Error marking notification as read:", error);
    res.status(500).json({ message: "Failed to mark notification as read" });
  }
};

export const deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", notificationId);

    if (error) throw error;

    res.status(200).json({ message: "Notification deleted" });
  } catch (error) {
    console.error("Error deleting notification:", error);
    res.status(500).json({ message: "Failed to delete notification" });
  }
};
