import { dataCivil, type DataCivil } from '@app/core';
import { fireEvent, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable } from 'react-native';
import { desenhar } from '../testes/servicosFalsos';
import { aplicarMascara, CampoData } from './CampoData';

function Exemplo({ aoMudar }: { aoMudar: (data: DataCivil | null) => void }) {
  const [valor, setValor] = useState<DataCivil | null>(dataCivil('2026-12-01'));
  return (
    <>
      <CampoData
        rotulo="Data"
        valor={valor}
        aoMudar={(data) => {
          setValor(data);
          aoMudar(data);
        }}
      />
      <Pressable accessibilityLabel="De fora" onPress={() => setValor(dataCivil('2026-05-04'))} />
    </>
  );
}

it('monta a máscara', () => {
  expect(['2', '241', '24/12/20', '24122026', '24x12y2026999'].map(aplicarMascara)).toEqual([
    '2',
    '24/1',
    '24/12/20',
    '24/12/2026',
    '24/12/2026',
  ]);
});

it('só entrega data que existe e aceita valor vindo de fora', async () => {
  const aoMudar = jest.fn();
  await desenhar(<Exemplo aoMudar={aoMudar} />);
  const campo = () => screen.getByLabelText('Data');
  expect(campo().props.value).toBe('01/12/2026');

  await fireEvent.changeText(campo(), '01/12/202');
  expect(aoMudar).toHaveBeenLastCalledWith(null);
  expect(campo().props.value).toBe('01/12/202');

  await fireEvent.changeText(campo(), '31/02/2026');
  expect(aoMudar).toHaveBeenLastCalledWith(null);
  expect(screen.getByText('Essa data não existe')).toBeTruthy();

  await fireEvent.changeText(campo(), '24/12/2026');
  expect(aoMudar).toHaveBeenLastCalledWith('2026-12-24');

  await fireEvent.press(screen.getByLabelText('De fora'));
  expect(campo().props.value).toBe('04/05/2026');
});
