import { useLocalSearchParams } from 'expo-router';
import { TelaDefeito } from '../../../telas/defeito';

export default function Rota() {
  const { produtoId } = useLocalSearchParams<{ produtoId: string }>();
  return <TelaDefeito produtoId={produtoId} />;
}
