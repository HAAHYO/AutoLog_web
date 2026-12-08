import './deposit.css';

import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm, useWatch } from 'react-hook-form';

import { formatAmount, groupDigits } from '@/shared/lib/money';
import { Button, ErrorAlert } from '@/shared/ui';

import { DEPOSIT_MAX_DIGITS, depositFormSchema, type DepositFormValues } from '../model/deposit';
import { useDeposit } from '../model/use-deposit';

const PRESETS = [
  { label: '+1만', amount: 10_000n },
  { label: '+10만', amount: 100_000n },
  { label: '+100만', amount: 1_000_000n },
  { label: '+1,000만', amount: 10_000_000n },
];

/** 입력값에서 숫자만 남긴다. 앞자리 0 은 버린다. */
function toDigits(value: string) {
  return value.replace(/\D/g, '').replace(/^0+/, '').slice(0, DEPOSIT_MAX_DIGITS);
}

export function DepositForm() {
  const deposit = useDeposit();
  const { control, handleSubmit, setValue, reset } = useForm<DepositFormValues>({
    resolver: zodResolver(depositFormSchema),
    defaultValues: { amount: '' },
  });
  const amount = useWatch({ control, name: 'amount' });
  const retrying = amount !== '' && deposit.isRetryFor({ amount });

  const addPreset = (add: bigint) => {
    // 원 단위 정수라 BigInt 로 더한다 (number 로 바꾸지 않는다).
    const next = (BigInt(amount || '0') + add).toString();
    if (next.length <= DEPOSIT_MAX_DIGITS) {
      setValue('amount', next, { shouldValidate: true });
    }
  };

  const onSubmit = handleSubmit((values) => {
    deposit.submit({ amount: values.amount }, { onSuccess: () => reset() });
  });

  return (
    <form className="deposit-form" onSubmit={onSubmit} noValidate>
      <Controller
        control={control}
        name="amount"
        render={({ field, fieldState }) => (
          <div className="deposit-form__field">
            <label htmlFor="deposit-amount" className="deposit-form__label">
              충전할 금액
            </label>
            <div className="deposit-form__input-wrap">
              <input
                id="deposit-amount"
                ref={field.ref}
                name={field.name}
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                className="deposit-form__input tabular"
                value={field.value ? groupDigits(field.value) : ''}
                onChange={(event) => field.onChange(toDigits(event.target.value))}
                onBlur={field.onBlur}
                disabled={deposit.isPending}
                aria-invalid={fieldState.invalid}
                aria-describedby={fieldState.error ? 'deposit-amount-error' : undefined}
              />
              <span className="deposit-form__unit">원</span>
            </div>
            {fieldState.error && (
              <p id="deposit-amount-error" className="deposit-form__error">
                {fieldState.error.message}
              </p>
            )}
          </div>
        )}
      />

      <div className="deposit-form__presets">
        {PRESETS.map((preset) => (
          <Button
            key={preset.label}
            variant="secondary"
            onClick={() => addPreset(preset.amount)}
            disabled={deposit.isPending}
          >
            {preset.label}
          </Button>
        ))}
        {amount && (
          <Button variant="ghost" onClick={() => reset()} disabled={deposit.isPending}>
            지우기
          </Button>
        )}
      </div>

      {deposit.error && <ErrorAlert error={deposit.error} />}

      <Button type="submit" block disabled={deposit.isPending}>
        {deposit.isPending ? '충전 중…' : retrying ? '같은 요청으로 다시 시도' : '원화 충전'}
      </Button>
      {retrying && (
        <p className="deposit-form__help">
          직전 요청의 결과를 받지 못했습니다. 같은 요청 키로 다시 보내므로 두 번 충전되지 않습니다.
        </p>
      )}

      {deposit.data && !deposit.isPending && (
        <div className="deposit-form__result" role="status">
          <p className="deposit-form__result-title">충전했습니다</p>
          <dl>
            <div>
              <dt>충전 금액</dt>
              <dd className="tabular">
                {formatAmount(deposit.data.amount, deposit.data.currency)}
              </dd>
            </div>
            <div>
              <dt>충전 후 잔액</dt>
              <dd className="tabular">
                {formatAmount(deposit.data.balance, deposit.data.currency)}
              </dd>
            </div>
            <div>
              <dt>거래 번호</dt>
              <dd className="deposit-form__tx">{deposit.data.txGroupId}</dd>
            </div>
          </dl>
        </div>
      )}
    </form>
  );
}
