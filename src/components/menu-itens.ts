import { Home, ClipboardList, UserCheck, Users, CalendarDays, CheckSquare, Music, Guitar, Megaphone } from "lucide-react";

export const ITENS = [
  { href: "/", rotulo: "Início", icone: Home },
  { href: "/inscricoes", rotulo: "Inscrições", icone: ClipboardList },
  { href: "/selecao", rotulo: "Seleção", icone: UserCheck },
  { href: "/membros", rotulo: "Membros", icone: Users },
  { href: "/agenda", rotulo: "Agenda", icone: CalendarDays },
  { href: "/presenca", rotulo: "Presença", icone: CheckSquare },
  { href: "/repertorio", rotulo: "Repertório", icone: Music },
  { href: "/equipamentos", rotulo: "Equipamentos", icone: Guitar },
  { href: "/avisos", rotulo: "Avisos", icone: Megaphone },
] as const;
