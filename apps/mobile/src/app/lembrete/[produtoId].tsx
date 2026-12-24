import { useLocalSearchParams } from 'expo-router';
import { TelaLembrete } from '../../telas/lembrete';

export default function Rota() {
  const { produtoId } = useLocalSearchParams<{ produtoId: string }>();
  return <TelaLembrete produtoId={produtoId} />;
}
