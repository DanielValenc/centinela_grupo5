import { Bell, Camera, Check, ChevronLeft, CloudRain, Eye, House, LucideIcon, Map, ShieldCheck, TriangleAlert, User, Waves } from 'lucide-react-native';

/** Íconos estilo Lucide de la línea gráfica (cuadrícula de 24 px, trazo de 2 px). */
const ICONOS = {
  atras: ChevronLeft,
  inicio: House,
  mapa: Map,
  evidencia: ShieldCheck,
  perfil: User,
  avisos: Bell,
  correcto: Check,
  lluvia: CloudRain,
  camara: Camera,
  alerta: TriangleAlert,
  ver: Eye,
  sismo: Waves,
} satisfies Record<string, LucideIcon>;

export type NombreIcono = keyof typeof ICONOS;

interface Props {
  nombre: NombreIcono;
  color: string;
  size?: number;
}

export function Icono({ nombre, color, size = 24 }: Props) {
  const Componente = ICONOS[nombre];
  return <Componente color={color} size={size} strokeWidth={2} />;
}
