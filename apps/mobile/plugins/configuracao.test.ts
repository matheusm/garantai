import config from '../app.config';

it('no Android, não pede o que não usa e desliga a repetição da rede', () => {
  expect(config.android?.blockedPermissions).toEqual(
    expect.arrayContaining([
      'android.permission.RECORD_AUDIO',
      'android.permission.SYSTEM_ALERT_WINDOW',
    ]),
  );
  expect(config.plugins).toContain('./plugins/redeAndroid');
});
