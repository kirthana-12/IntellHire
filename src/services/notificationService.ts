import { supabase } from "../lib/supabase";

// =====================================================
// TYPE
// =====================================================

export interface Notification {
  notification_id: number;
  candidate_id: number;
  message: string;
  type: string;
  sent_date: string;
  application_id: number | null;
  notification_type: string;
  is_read: boolean;
  created_at: string;
}

// =====================================================
// GET CURRENT CANDIDATE ID
// =====================================================

export async function getCurrentCandidateId(): Promise<number> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError) {
    throw authError;
  }

  if (!user?.email) {
    throw new Error("Candidate is not logged in.");
  }

  const { data, error } = await supabase
    .from("candidate")
    .select("candidate_id")
    .eq("email", user.email)
    .maybeSingle();

  if (error) {
    throw error;
  }

  if (!data) {
    throw new Error("Candidate profile not found.");
  }

  return Number(data.candidate_id);
}

// =====================================================
// GET CANDIDATE NOTIFICATIONS
// =====================================================

export async function getCandidateNotifications(): Promise<
  Notification[]
> {
  const candidateId = await getCurrentCandidateId();

  const { data, error } = await supabase
    .from("notification")
    .select(
      `
      notification_id,
      candidate_id,
      message,
      type,
      sent_date,
      application_id,
      notification_type,
      is_read,
      created_at
      `
    )
    .eq("candidate_id", candidateId)
    .order("created_at", {
      ascending: false,
    });

  if (error) {
    throw error;
  }

  return (data ?? []) as Notification[];
}

// =====================================================
// ALIAS
// =====================================================
// This also allows other components to use getNotifications()
// if needed.

export async function getNotifications(): Promise<
  Notification[]
> {
  return getCandidateNotifications();
}

// =====================================================
// GET UNREAD NOTIFICATION COUNT
// =====================================================

export async function getUnreadNotificationCount(): Promise<number> {
  const candidateId = await getCurrentCandidateId();

  const { count, error } = await supabase
    .from("notification")
    .select("notification_id", {
      count: "exact",
      head: true,
    })
    .eq("candidate_id", candidateId)
    .eq("is_read", false);

  if (error) {
    throw error;
  }

  return count ?? 0;
}

// =====================================================
// MARK ONE NOTIFICATION AS READ
// =====================================================

export async function markNotificationAsRead(
  notificationId: number
) {
  const candidateId = await getCurrentCandidateId();

  const { data, error } = await supabase
    .from("notification")
    .update({
      is_read: true,
    })
    .eq("notification_id", notificationId)
    .eq("candidate_id", candidateId)
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Notification;
}

// =====================================================
// MARK ALL NOTIFICATIONS AS READ
// =====================================================

export async function markAllNotificationsAsRead(): Promise<void> {
  const candidateId = await getCurrentCandidateId();

  const { error } = await supabase
    .from("notification")
    .update({
      is_read: true,
    })
    .eq("candidate_id", candidateId)
    .eq("is_read", false);

  if (error) {
    throw error;
  }
}

// =====================================================
// CREATE NOTIFICATION
// =====================================================

export async function createNotification(notification: {
  candidate_id: number;
  message: string;
  type: string;
  application_id?: number | null;
  notification_type?: string;
}) {
  const today = new Date()
    .toISOString()
    .split("T")[0];

  const { data, error } = await supabase
    .from("notification")
    .insert({
      candidate_id: notification.candidate_id,
      message: notification.message,
      type: notification.type,
      sent_date: today,
      application_id:
        notification.application_id ?? null,
      notification_type:
        notification.notification_type ?? "general",
      is_read: false,
    })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return data as Notification;
}

// =====================================================
// DELETE NOTIFICATION
// =====================================================

export async function deleteNotification(
  notificationId: number
): Promise<void> {
  const candidateId = await getCurrentCandidateId();

  const { error } = await supabase
    .from("notification")
    .delete()
    .eq("notification_id", notificationId)
    .eq("candidate_id", candidateId);

  if (error) {
    throw error;
  }
}