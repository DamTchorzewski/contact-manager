import { Calendar, Handshake, Mail, MessageSquare, Phone, Sparkles } from "lucide-react";
import type { InteractionKind } from "@/domain/interaction";

export const kindIcons: Record<InteractionKind, typeof Phone> = {
  meeting: Calendar,
  call: Phone,
  message: MessageSquare,
  email: Mail,
  intro: Handshake,
  other: Sparkles,
};
