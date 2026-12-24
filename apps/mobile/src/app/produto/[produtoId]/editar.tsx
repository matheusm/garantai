import { useLocalSearchParams } from 'expo-router';
import { TelaEditarProduto } from '../../../telas/editarProduto';

export default function Rota() {
  const { produtoId } = useLocalSearchParams<{ produtoId: string }>();
  return <TelaEditarProduto produtoId={produtoId} />;
}
