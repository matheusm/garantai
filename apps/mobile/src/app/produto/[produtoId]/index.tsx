import { useLocalSearchParams } from 'expo-router';
import { TelaProduto } from '../../../telas/produto';

export default function Rota() {
  const { produtoId } = useLocalSearchParams<{ produtoId: string }>();
  return <TelaProduto produtoId={produtoId} />;
}
