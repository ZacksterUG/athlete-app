import { useForm } from 'react-hook-form'
import MeasurementInput from '../ui/MeasurementInput'

export default function DifferentiationTable({ defaultData = {} }) {
  const { register, watch, setValue } = useForm({
    defaultValues: {
      left_target: defaultData.left_target_values || ['', '', ''],
      left_actual: defaultData.left_actual_values || ['', '', ''],
      right_target: defaultData.right_target_values || ['', '', ''],
      right_actual: defaultData.right_actual_values || ['', '', ''],
      left_status: defaultData.left_status || 'good',
      right_status: defaultData.right_status || 'good',
    },
  })

  const leftTarget = watch('left_target')
  const leftActual = watch('left_actual')
  const rightTarget = watch('right_target')
  const rightActual = watch('right_actual')

  const calcError = (actual, target) => {
    const a = actual.map(Number).filter((v) => !isNaN(v))
    const t = target.map(Number).filter((v) => !isNaN(v))
    const n = Math.min(a.length, t.length)
    if (n === 0) return null
    let total = 0
    for (let i = 0; i < n; i++) {
      if (t[i] !== 0) total += (Math.abs(a[i] - t[i]) / t[i]) * 100
    }
    return (total / n).toFixed(1)
  }

  const leftError = calcError(leftActual, leftTarget)
  const rightError = calcError(rightActual, rightTarget)

  const addMeasurement = (field) => {
    const current = watch(field)
    setValue(field, [...current, ''])
  }

  const removeMeasurement = (field, index) => {
    const current = watch(field)
    if (current.length <= 3) return
    setValue(field, current.filter((_, i) => i !== index))
  }

  const renderCells = (field, values, onChange) =>
    values.map((val, i) => (
      <td key={i} className="px-4 py-3.5">
        <MeasurementInput
          value={val}
          onChange={(v) => {
            const updated = [...values]
            updated[i] = v
            onChange(updated)
          }}
          onRemove={() => removeMeasurement(field, i)}
          canRemove={values.length > 3}
        />
      </td>
    ))

  const statusSelect = (field) => (
    <select
      {...register(field)}
      className="px-3 py-2.5 border-2 border-border rounded-xl text-sm appearance-none cursor-pointer w-[140px] bg-white focus:border-primary font-medium"
    >
      <option value="good">✓ Высокий</option>
      <option value="warning">⚠ Средний</option>
      <option value="danger">✗ Низкий</option>
    </select>
  )

  const thClass = 'px-4 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider bg-bg border-b border-border text-center'
  const tdClass = 'px-4 py-3.5 border-b border-border/40 text-center'

  const renderTable = (side, target, actual, error, statusField) => (
    <div>
      <h4 className="font-bold text-text-primary mb-4 flex items-center gap-2.5">
        <div className={`w-3 h-3 rounded-full ${side === 'left' ? 'bg-blue-400' : 'bg-purple-400'}`} />
        {side === 'left' ? 'Левая рука' : 'Правая рука'}
      </h4>
      <div className="overflow-x-auto rounded-xl border border-border/60 mb-6">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${thClass} text-left`} style={{ width: 70 }}></th>
              {target.map((_, i) => (
                <th key={i} className={thClass}>
                  Замер {i + 1}
                </th>
              ))}
              <th className={thClass}>Средняя ошибка</th>
              <th className={thClass}>Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} font-bold text-left text-text-secondary`}>Цель</td>
              {renderCells(`${side}_target`, target, (v) =>
                setValue(`${side}_target`, v)
              )}
              <td className={`${tdClass} font-bold text-text-primary`}>
                {error !== null ? `${error}%` : '—'}
              </td>
              <td className={tdClass} rowSpan={2} style={{ verticalAlign: 'middle' }}>
                {statusSelect(statusField)}
              </td>
            </tr>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} font-bold text-left text-text-secondary`}>Факт</td>
              {renderCells(`${side}_actual`, actual, (v) =>
                setValue(`${side}_actual`, v)
              )}
              <td className={`${tdClass} font-bold text-text-primary`}>
                {error !== null ? `${error}%` : '—'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className="flex items-center gap-3 mb-2">
        <button
          type="button"
          onClick={() => {
            addMeasurement(`${side}_target`)
            addMeasurement(`${side}_actual`)
          }}
          className="px-5 py-2.5 rounded-xl font-semibold bg-white text-text-primary border-2 border-border hover:bg-bg hover:border-primary/40 transition-all text-sm"
        >
          +1 Замер
        </button>
        <span className="text-sm text-text-secondary font-medium">
          Замеров: {target.length} (минимум 3)
        </span>
      </div>
    </div>
  )

  return (
    <div className="space-y-8">
      {renderTable('left', leftTarget, leftActual, leftError, 'left_status')}
      {renderTable('right', rightTarget, rightActual, rightError, 'right_status')}

      {/* Общая ошибка */}
      {leftError !== null && rightError !== null && (
        <div className="bg-gradient-to-r from-blue-50/80 to-sky-50/80 border border-blue-200/60 rounded-2xl p-6 text-center">
          <span className="text-sm font-semibold text-text-secondary">
            Общая средняя ошибка:{' '}
          </span>
          <span className="text-3xl font-black text-primary ml-2">
            {((parseFloat(leftError) + parseFloat(rightError)) / 2).toFixed(1)}%
          </span>
        </div>
      )}
    </div>
  )
}
