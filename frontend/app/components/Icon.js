import {
  Sparkles,
  Plus,
  MessageCircle,
  Files,
  UserRound,
  Paperclip,
  Send,
  X,
  FileText,
  Copy,
} from "lucide-react";

const icons = {
  sparkles: Sparkles,
  plus: Plus,
  message: MessageCircle,
  files: Files,
  user: UserRound,
  paperclip: Paperclip,
  send: Send,
  x: X,
  file: FileText,
  copy: Copy,
};

export default function Icon({ name, size = 20, ...props }) {
  const IconComponent = icons[name];

  if (!IconComponent) {
    console.warn(`Icon "${name}" does not exist.`);
    return null;
  }

  return (
    <IconComponent
      size={size}
      strokeWidth={1.7}
      aria-hidden="true"
      className="shrink-0"
      {...props}
    />
  );
}
