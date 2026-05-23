import { useForm } from 'react-hook-form'
import MeasurementInput from '../ui/MeasurementInput'

export default function SpeedStrengthTable({ defaultData = {} }) {
  const { register, watch, setValue } = useForm({
    defaultValues: {
      jump_with_run: defaultData.jump_with_run || ['', '', '', '', ''],
      jump_without_run: defaultData.jump_without_run || ['', '', '', '', ''],
      jump_static: defaultData.jump_static || ['', '', '', '', ''],
      diff_target: defaultData.diff_target_values || ['', '', '', '', ''],
      diff_actual: defaultData.diff_actual_values || ['', '', '', '', ''],
      run_status: defaultData.run_status || 'good',
      norun_status: defaultData.norun_status || 'good',
      static_status: defaultData.static_status || 'good',
      diff_movement_status: defaultData.diff_movement_status || 'good',
    },
  })

  const withRun = watch('jump_with_run')
  const withoutRun = watch('jump_without_run')
  const static_ = watch('jump_static')
  const diffTarget = watch('diff_target')
  const diffActual = watch('diff_actual')

  const calcStats = (values) => {
    const nums = values.map(Number).filter((v) => !isNaN(v))
    if (nums.length === 0) return { min: '—', max: '—', avg: '—' }
    return {
      min: Math.min(...nums).toFixed(1),
      max: Math.max(...nums).toFixed(1),
      avg: (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1),
    }
  }

  const calcDiffError = (actual, target) => {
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

  const withRunStats = calcStats(withRun)
  const withoutRunStats = calcStats(withoutRun)
  const staticStats = calcStats(static_)
  const diffError = calcDiffError(diffActual, diffTarget)

  const addMeasurement = (field) => {
    const current = watch(field)
    setValue(field, [...current, ''])
  }

  const removeMeasurement = (field, index) => {
    const current = watch(field)
    if (current.length <= 3) return
    setValue(field, current.filter((_, i) => i !== index))
  }

  const renderCells = (field, values) =>
    values.map((val, i) => (
      <td key={i} className="px-4 py-3.5">
        <MeasurementInput
          value={val}
          onChange={(v) => {
            const updated = [...values]
            updated[i] = v
            setValue(field, updated)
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

  return (
    <div className="space-y-8">
      {/* Выпрыгивания */}
      <div className="overflow-x-auto rounded-xl border border-border/60">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${thClass} sticky left-0 z-10 text-left`} style={{ minWidth: 140 }}>
                Тип прыжка
              </th>
              {withRun.map((_, i) => (
                <th key={i} className={thClass}>{i + 1}</th>
              ))}
              <th className={thClass}>Мин</th>
              <th className={thClass}>Макс</th>
              <th className={thClass}>Среднее</th>
              <th className={thClass}>Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} sticky left-0 bg-white z-10 font-semibold text-left`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                  С руками (с/р)
                </div>
              </td>
              {renderCells('jump_with_run', withRun)}
              <td className={`${tdClass} font-bold text-text-primary`}>{withRunStats.min}</td>
              <td className={`${tdClass} font-bold text-primary`}>{withRunStats.max}</td>
              <td className={`${tdClass} font-bold text-text-primary`}>{withRunStats.avg}</td>
              <td className={tdClass}>{statusSelect('run_status')}</td>
            </tr>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} sticky left-0 bg-white z-10 font-semibold text-left`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                  Без рук (б/р)
                </div>
              </td>
              {renderCells('jump_without_run', withoutRun)}
              <td className={`${tdClass} font-bold text-text-primary`}>{withoutRunStats.min}</td>
              <td className={`${tdClass} font-bold text-primary`}>{withoutRunStats.max}</td>
              <td className={`${tdClass} font-bold text-text-primary`}>{withoutRunStats.avg}</td>
              <td className={tdClass}>{statusSelect('norun_status')}</td>
            </tr>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} sticky left-0 bg-white z-10 font-semibold text-left`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  Из статики
                </div>
              </td>
              {renderCells('jump_static', static_)}
              <td className={`${tdClass} font-bold text-text-primary`}>{staticStats.min}</td>
              <td className={`${tdClass} font-bold text-primary`}>{staticStats.max}</td>
              <td className={`${tdClass} font-bold text-text-primary`}>{staticStats.avg}</td>
              <td className={tdClass}>{statusSelect('static_status')}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            addMeasurement('jump_with_run')
            addMeasurement('jump_without_run')
            addMeasurement('jump_static')
          }}
          className="px-5 py-2.5 rounded-xl font-semibold bg-white text-text-primary border-2 border-border hover:bg-bg hover:border-primary/40 transition-all text-sm"
        >
          +1 Замер
        </button>
        <span className="text-sm text-text-secondary font-medium">
          Замеров: {withRun.length} (минимум 3, максимум 7)
        </span>
      </div>

      {/* Средние значения */}
      <div className="bg-gradient-to-r from-slate-50 to-gray-50 rounded-2xl border border-slate-200/60 p-6">
        <div className="text-xs font-bold text-text-secondary uppercase tracking-wider mb-5 text-center">
          Средние показатели
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-5">
          <div className="bg-white rounded-2xl p-5 text-center shadow-sm">
            <div className="text-sm font-medium text-text-secondary mb-1">С руками (с/р)</div>
            <div className="text-3xl font-black text-primary">{withRunStats.avg}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 text-center shadow-sm">
            <div className="text-sm font-medium text-text-secondary mb-1">Без рук (б/р)</div>
            <div className="text-3xl font-black text-primary">{withoutRunStats.avg}</div>
          </div>
          <div className="bg-white rounded-2xl p-5 text-center shadow-sm">
            <div className="text-sm font-medium text-text-secondary mb-1">Из статики</div>
            <div className="text-3xl font-black text-primary">{staticStats.avg}</div>
          </div>
        </div>
      </div>

      {/* Дифференцирование */}
      <div>
        <h4 className="font-bold text-text-primary mb-4 flex items-center gap-2.5">
          <div className="w-3 h-3 rounded-full bg-emerald-400" />
          Дифференцирование движений
        </h4>
        <div className="overflow-x-auto rounded-xl border border-border/60">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={`${thClass} text-left`} style={{ width: 70 }}></th>
                {diffTarget.map((_, i) => (
                  <th key={i} className={thClass}>Замер {i + 1}</th>
                ))}
                <th className={thClass}>Ошибка</th>
                <th className={thClass}>Статус</th>
              </tr>
            </thead>
            <tbody>
              <tr className="bg-white hover:bg-blue-50/30 transition-colors">
                <td className={`${tdClass} font-bold text-left text-text-secondary`}>Цель</td>
                {renderCells('diff_target', diffTarget)}
                <td className={`${tdClass} font-bold text-text-primary`} rowSpan={2} style={{ verticalAlign: 'middle' }}>
                  {diffError !== null ? `${diffError}%` : '—'}
                </td>
                <td className={tdClass} rowSpan={2} style={{ verticalAlign: 'middle' }}>
                  {statusSelect('diff_movement_status')}
                </td>
              </tr>
              <tr className="bg-white hover:bg-blue-50/30 transition-colors">
                <td className={`${tdClass} font-bold text-left text-text-secondary`}>Факт</td>
                {renderCells('diff_actual', diffActual)}
              </tr>
            </tbody>
          </table>
        </div>
        <div className="flex items-center gap-3 mt-4">
          <button
            type="button"
            onClick={() => {
              addMeasurement('diff_target')
              addMeasurement('diff_actual')
            }}
            className="px-5 py-2.5 rounded-xl font-semibold bg-white text-text-primary border-2 border-border hover:bg-bg hover:border-primary/40 transition-all text-sm"
          >
            +1 Замер
          </button>
          <span className="text-sm text-text-secondary font-medium">
            Замеров: {diffTarget.length} (минимум 3, максимум 7)
          </span>
        </div>
      </div>
    </div>
  )
}
