import { useState } from 'react'
import { useForm } from 'react-hook-form'
import MeasurementInput from '../ui/MeasurementInput'

export default function DynamometryTable({ defaultData = {} }) {
  const { register, watch, setValue } = useForm({
    defaultValues: {
      left: defaultData.measurements?.left || ['', '', ''],
      right: defaultData.measurements?.right || ['', '', ''],
      left_status: defaultData.left_status || 'good',
      right_status: defaultData.right_status || 'good',
      overall_status: defaultData.overall_status || 'good',
    },
  })

  const leftValues = watch('left')
  const rightValues = watch('right')

  const calcStats = (values) => {
    const nums = values.map(Number).filter((v) => !isNaN(v))
    if (nums.length === 0) return { min: '—', max: '—', avg: '—' }
    return {
      min: Math.min(...nums).toFixed(1),
      max: Math.max(...nums).toFixed(1),
      avg: (nums.reduce((a, b) => a + b, 0) / nums.length).toFixed(1),
    }
  }

  const leftStats = calcStats(leftValues)
  const rightStats = calcStats(rightValues)

  const allValues = [...leftValues, ...rightValues]
    .map(Number)
    .filter((v) => !isNaN(v))
  const overallStats =
    allValues.length > 0
      ? {
          min: Math.min(...allValues).toFixed(1),
          max: Math.max(...allValues).toFixed(1),
          avg: (allValues.reduce((a, b) => a + b, 0) / allValues.length).toFixed(1),
        }
      : { min: '—', max: '—', avg: '—' }

  const addMeasurement = (hand) => {
    const current = watch(hand)
    setValue(hand, [...current, ''])
  }

  const removeMeasurement = (hand, index) => {
    const current = watch(hand)
    if (current.length <= 3) return
    setValue(hand, current.filter((_, i) => i !== index))
  }

  const renderMeasurementCells = (hand, values) =>
    values.map((val, i) => (
      <td key={i} className="px-4 py-3.5">
        <MeasurementInput
          value={val}
          onChange={(v) => {
            const updated = [...values]
            updated[i] = v
            setValue(hand, updated)
          }}
          onRemove={() => removeMeasurement(hand, i)}
          canRemove={values.length > 3}
        />
      </td>
    ))

  const statusOptions = (field) => (
    <select
      {...register(field)}
      className="px-3 py-2.5 border-2 border-border rounded-xl text-sm appearance-none cursor-pointer w-[140px] bg-white focus:border-primary font-medium"
    >
      <option value="good">✓ Высокий</option>
      <option value="warning">⚠ Средний</option>
      <option value="danger">✗ Низкий</option>
    </select>
  )

  const thClass = 'px-4 py-3.5 text-xs font-bold text-text-secondary uppercase tracking-wider bg-bg border-b border-border'
  const tdClass = 'px-4 py-3.5 border-b border-border/40'

  return (
    <div>
      <div className="overflow-x-auto rounded-xl border border-border/60">
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={`${thClass} sticky left-0 z-10 min-w-[90px] text-left`}>
                Рука
              </th>
              {leftValues.map((_, i) => (
                <th key={i} className={`${thClass} text-center`}>
                  Замер {i + 1}
                </th>
              ))}
              <th className={`${thClass} text-center`}>Мин</th>
              <th className={`${thClass} text-center`}>Макс</th>
              <th className={`${thClass} text-center`}>Среднее</th>
              <th className={`${thClass} text-center`}>Статус</th>
            </tr>
          </thead>
          <tbody>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} sticky left-0 bg-white z-10 font-bold text-text-primary`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-blue-400" />
                  Левая
                </div>
              </td>
              {renderMeasurementCells('left', leftValues)}
              <td className={`${tdClass} text-center font-bold text-text-primary`}>{leftStats.min}</td>
              <td className={`${tdClass} text-center font-bold text-primary`}>{leftStats.max}</td>
              <td className={`${tdClass} text-center font-bold text-text-primary`}>{leftStats.avg}</td>
              <td className={tdClass}>{statusOptions('left_status')}</td>
            </tr>
            <tr className="bg-white hover:bg-blue-50/30 transition-colors">
              <td className={`${tdClass} sticky left-0 bg-white z-10 font-bold text-text-primary`}>
                <div className="flex items-center gap-2">
                  <div className="w-2.5 h-2.5 rounded-full bg-purple-400" />
                  Правая
                </div>
              </td>
              {renderMeasurementCells('right', rightValues)}
              <td className={`${tdClass} text-center font-bold text-text-primary`}>{rightStats.min}</td>
              <td className={`${tdClass} text-center font-bold text-primary`}>{rightStats.max}</td>
              <td className={`${tdClass} text-center font-bold text-text-primary`}>{rightStats.avg}</td>
              <td className={tdClass}>{statusOptions('right_status')}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr className="bg-gradient-to-r from-blue-50/80 to-sky-50/80">
              <td className="px-4 py-4 text-right font-bold text-text-primary border-b-0" colSpan={3}>
                Общие показатели:
              </td>
              <td className="px-4 py-4 text-center font-bold text-text-primary border-b-0">{overallStats.min}</td>
              <td className="px-4 py-4 text-center font-bold text-primary border-b-0">{overallStats.max}</td>
              <td className="px-4 py-4 text-center font-bold text-text-primary border-b-0">{overallStats.avg}</td>
              <td className="px-4 py-4 border-b-0">{statusOptions('overall_status')}</td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="mt-4 flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            addMeasurement('left')
            addMeasurement('right')
          }}
          className="px-5 py-2.5 rounded-xl font-semibold bg-white text-text-primary border-2 border-border hover:bg-bg hover:border-primary/40 transition-all text-sm"
        >
          +1 Замер
        </button>
        <span className="text-sm text-text-secondary font-medium">
          Замеров: {leftValues.length} (минимум 3)
        </span>
      </div>
    </div>
  )
}
