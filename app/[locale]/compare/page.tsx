'use client'

import { useEffect, useMemo, useState, Suspense } from 'react'
import { useTranslations } from 'next-intl'
import { useParams, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useTheme } from '@/components/ThemeProvider'
import { useAuth } from '@/components/AuthProvider'
import AuthButton from '@/components/AuthButton'
import { Icon } from '@/components/planner/ui'
import LocaleSwitcher from '@/components/LocaleSwitcher'
import BrandMark from '@/components/BrandMark'
import ReadOnlyCalendarGrid from '@/components/ReadOnlyCalendarGrid'
import OverlapList from '@/components/OverlapList'
import { listSaves, loadSave } from '@/lib/plan/storage'
import { toLegacyV1 } from '@/lib/plan/legacy'
import { toPlanV2 } from '@/lib/plan/migrate'
import type { PlanV2 } from '@/lib/plan/types'
import { fetchCloudBoards } from '@/lib/cloud-boards'
import { authFetch } from '@/lib/auth'
import { loadShareFromUrl } from '@/lib/plan/share'
import { compareBoards } from '@/lib/compare'
import type { CalendarState } from '@/lib/types'

interface BoardOption {
  id: string
  name: string
  source: 'local' | 'cloud'
  state: CalendarState
}

interface CompareSelection {
  boardA: BoardOption
  boardBName: string
  boardBState: CalendarState
}

export default function ComparePage() {
  return (
    <Suspense fallback={<div className="min-h-screen" aria-busy="true" />}>
      <ComparePageInner />
    </Suspense>
  )
}

function ComparePageInner() {
  const { locale } = useParams() as { locale: string }
  const searchParams = useSearchParams()
  const { theme, toggleTheme } = useTheme()
  const { user } = useAuth()
  const t = useTranslations('compare')
  const ct = useTranslations('common')
  const bt = useTranslations('boards')
  const calT = useTranslations('calendar')

  const preselectedBoardA = searchParams.get('boardA')

  const [boards, setBoards] = useState<BoardOption[]>([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [boardAId, setBoardAId] = useState('')
  const [useSharedLink, setUseSharedLink] = useState(false)
  const [boardBId, setBoardBId] = useState('')
  const [sharedLink, setSharedLink] = useState('')
  const [sharedLinkError, setSharedLinkError] = useState<string | null>(null)

  const [showActivityOverlaps, setShowActivityOverlaps] = useState(true)
  const [showGapOverlaps, setShowGapOverlaps] = useState(true)
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar')

  const [selection, setSelection] = useState<CompareSelection | null>(null)
  const [comparison, setComparison] = useState<ReturnType<typeof compareBoards> | null>(null)
  const [compareError, setCompareError] = useState<string | null>(null)

  useEffect(() => {
    if (boardBId && boardBId === boardAId) {
      setBoardBId('')
    }
  }, [boardAId, boardBId])

  useEffect(() => {
    async function load() {
      try {
        const options: BoardOption[] = []
        // Compare works on one child at a time: plans with several children get one option each.
        const perPerson = (plan: PlanV2, id: string, name: string, source: 'local' | 'cloud') => {
          plan.people.forEach((person, i) => {
            const many = plan.people.length > 1
            options.push({
              id: many && i > 0 ? `${id}#${person.id}` : id,
              name: many ? `${name} – ${person.name || String(i + 1)}` : name,
              source,
              state: toLegacyV1(plan, person.id),
            })
          })
        }
        listSaves().forEach(entry => {
          const plan = loadSave(entry.name)
          if (plan) perPerson(plan, `local:${entry.name}`, entry.name, 'local')
        })

        if (user) {
          try {
            const cloud = await fetchCloudBoards()
            for (const cb of cloud) {
              const resp = await authFetch(`/api/boards/${encodeURIComponent(cb.id)}`, {
                headers: { 'Accept': 'application/json' },
              })
              if (!resp.ok) continue
              const data = await resp.json()
              if (data.board?.state) perPerson(toPlanV2(data.board.state), `cloud:${cb.id}`, cb.name, 'cloud')
            }
          } catch (err) {
            console.error('Failed to load cloud boards for compare:', err)
          }
        }

        setBoards(options)

        if (preselectedBoardA && options.some(b => b.id === preselectedBoardA)) {
          setBoardAId(preselectedBoardA)
        }
      } catch (err) {
        setLoadError(bt('error'))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [user, bt, preselectedBoardA])

  const boardA = useMemo(() => boards.find(b => b.id === boardAId), [boards, boardAId])

  const handleCompare = async () => {
    setCompareError(null)
    setSharedLinkError(null)
    setComparison(null)
    setSelection(null)

    if (!boardA) {
      setCompareError(t('selectBoardA'))
      return
    }

    let boardBName = ''
    let boardBState: CalendarState | null = null

    if (useSharedLink) {
      if (!sharedLink.trim()) {
        setSharedLinkError(t('pasteLink'))
        return
      }
      const result = await loadShareFromUrl(sharedLink.trim()).catch(() => null)
      if (!result) {
        setSharedLinkError(t('invalidLink'))
        return
      }
      boardBState = toLegacyV1(result.plan)
      boardBName = result.plan.savedName || result.plan.name || t('sharedBoard')
    } else {
      const selectedB = boards.find(b => b.id === boardBId)
      if (!selectedB) {
        setCompareError(t('selectBoardB'))
        return
      }
      if (selectedB.id === boardA.id) {
        setCompareError(t('selectDifferent'))
        return
      }
      boardBState = selectedB.state
      boardBName = selectedB.name
    }

    if (!boardBState) {
      setCompareError(bt('error'))
      return
    }

    try {
      const result = compareBoards(boardA.state, boardBState, {
        showActivityOverlaps,
        showGapOverlaps,
      })
      setSelection({ boardA, boardBName, boardBState })
      setComparison(result)
    } catch (err) {
      setCompareError(bt('error'))
    }
  }

  const canCompare = boardAId && (useSharedLink ? sharedLink.trim() : boardBId)

  return (
    <div className="min-h-screen bg-page dark:bg-page-dark text-primary dark:text-primary-dark font-sans">
      <a href="#main" className="pl-skip">{ct('skipToContent')}</a>
      <header className="bg-gradient-to-br from-header to-header-dark text-white no-print">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex flex-col sm:flex-row sm:justify-between gap-4">
            <div className="flex items-start gap-4">
              <Link href={`/${locale}`} className="shrink-0 hover:opacity-85 transition-opacity" title={ct('backToHome')}>
                <BrandMark size={56} />
              </Link>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3">
                  {t('title')}
                </h1>
                <p className="text-teal-100/80 text-sm mt-1">{t('subtitle')}</p>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <LocaleSwitcher className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-sm font-medium text-white appearance-none border-none cursor-pointer" />
              <AuthButton variant="light" />
              <button
                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors text-sm"
                onClick={toggleTheme}
                title={theme === 'dark' ? ct('light') : ct('dark')}
              >
                {theme === 'dark' ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"/></svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"/></svg>
                )}
                <span className="hidden sm:inline">{theme === 'dark' ? ct('light') : ct('dark')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="max-w-7xl mx-auto px-6 py-8 outline-none">
        {loading ? (
          <div className="text-center py-16 text-pl-muted">{ct('loading')}</div>
        ) : loadError ? (
          <div className="bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-xl p-4 text-sm text-rose-700 dark:text-rose-300">
            {loadError}
          </div>
        ) : boards.length === 0 ? (
          <div className="text-center py-16 bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-teal-100 dark:bg-teal-900/30 flex items-center justify-center">
              <Icon name="folder" size={28} className="text-teal-600 dark:text-teal-400" />
            </div>
            <h2 className="text-lg font-medium text-primary dark:text-primary-dark mb-2">{t('needTwoBoards')}</h2>
            <p className="text-sm text-pl-muted mb-6 max-w-sm mx-auto">{t('needTwoBoardsDesc')}</p>
            <Link
              href={`/${locale}/calendar?new`}
              className="inline-block px-5 py-2.5 rounded-lg text-sm font-medium cursor-pointer transition-colors bg-pl-accent text-pl-onaccent border-none hover:brightness-110 no-underline"
            >
              {ct('createNew')}
            </Link>
          </div>
        ) : (
          <>
            <div className="bg-teal-50 dark:bg-teal-900/20 border border-teal-200 dark:border-teal-800 rounded-xl p-5 mb-6">
              <h2 className="text-sm font-semibold text-teal-800 dark:text-teal-200 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
                {t('whatItDoesTitle')}
              </h2>
              <p className="text-sm text-teal-800 dark:text-teal-200 mb-4">{t('whatItDoesDesc')}</p>
              <h2 className="text-sm font-semibold text-teal-800 dark:text-teal-200 mb-2 flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
                {t('howItWorksTitle')}
              </h2>
              <p className="text-sm text-teal-800 dark:text-teal-200">{t('howItWorksDesc')}</p>
            </div>

            <div className="bg-card dark:bg-card-dark border border-border dark:border-border-dark rounded-xl p-5 mb-8">
              <div className="mb-4">
                <label className="block text-sm font-medium text-primary dark:text-primary-dark mb-1.5">{t('boardALabel')}</label>
                <select
                  className="w-full px-3 py-2 border border-border dark:border-border-dark rounded-lg text-sm font-sans bg-card dark:bg-card-dark text-primary dark:text-primary-dark"
                  value={boardAId}
                  onChange={e => setBoardAId(e.target.value)}
                >
                  <option value="">{t('selectBoard')}</option>
                  {boards.map(b => (
                    <option key={b.id} value={b.id}>
                      {b.name} {b.source === 'cloud' ? `(${t('cloud')})` : `(${t('local')})`}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <label className="text-sm font-medium text-primary dark:text-primary-dark">{t('boardBLabel')}</label>
                  <label className="flex items-center gap-1.5 text-xs text-pl-muted cursor-pointer ml-auto">
                    <input
                      type="checkbox"
                      className="w-3.5 h-3.5 rounded border-border dark:border-border-dark"
                      checked={useSharedLink}
                      onChange={e => {
                        setUseSharedLink(e.target.checked)
                        setSharedLink('')
                        setBoardBId('')
                        setSharedLinkError(null)
                      }}
                    />
                    {t('useSharedLink')}
                  </label>
                </div>

                {useSharedLink ? (
                  <>
                    <input
                      type="text"
                      className="w-full px-3 py-2 border border-border dark:border-border-dark rounded-lg text-sm font-sans bg-card dark:bg-card-dark text-primary dark:text-primary-dark"
                      placeholder={t('linkPlaceholder')}
                      value={sharedLink}
                      onChange={e => {
                        setSharedLink(e.target.value)
                        setSharedLinkError(null)
                      }}
                    />
                    {sharedLinkError && (
                      <div className="mt-2 text-xs text-rose-600 dark:text-rose-400">{sharedLinkError}</div>
                    )}
                  </>
                ) : (
                  <select
                    className="w-full px-3 py-2 border border-border dark:border-border-dark rounded-lg text-sm font-sans bg-card dark:bg-card-dark text-primary dark:text-primary-dark"
                    value={boardBId}
                    onChange={e => setBoardBId(e.target.value)}
                  >
                    <option value="">{t('selectBoard')}</option>
                    {boards.filter(b => b.id !== boardAId).map(b => (
                      <option key={b.id} value={b.id}>
                        {b.name} {b.source === 'cloud' ? `(${t('cloud')})` : `(${t('local')})`}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 mb-4">
                <label className="flex items-center gap-2 text-sm text-primary dark:text-primary-dark cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-border dark:border-border-dark"
                    checked={showActivityOverlaps}
                    onChange={e => setShowActivityOverlaps(e.target.checked)}
                  />
                  {t('showActivityOverlaps')}
                </label>
                <label className="flex items-center gap-2 text-sm text-primary dark:text-primary-dark cursor-pointer">
                  <input
                    type="checkbox"
                    className="w-4 h-4 rounded border-border dark:border-border-dark"
                    checked={showGapOverlaps}
                    onChange={e => setShowGapOverlaps(e.target.checked)}
                  />
                  {t('showGapOverlaps')}
                </label>
              </div>

              <button
                className="px-5 py-2.5 rounded-lg text-sm font-medium font-sans cursor-pointer transition-colors bg-pl-accent text-pl-onaccent border-none hover:brightness-110 disabled:opacity-60"
                onClick={handleCompare}
                disabled={!canCompare}
              >
                {t('compareButton')}
              </button>

              {compareError && (
                <div className="mt-4 bg-rose-50 dark:bg-rose-900/20 border border-rose-200 dark:border-rose-800 rounded-lg p-3 text-sm text-rose-700 dark:text-rose-300">
                  {compareError}
                </div>
              )}
            </div>

            {comparison && selection && (
              <>
                {comparison.message === 'noOverlap' ? (
                  <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 rounded-xl p-5 text-center">
                    <Icon name="info" size={28} className="mx-auto mb-2 text-amber-600 dark:text-amber-400" />
                    <h2 className="text-lg font-semibold text-primary dark:text-primary-dark mb-1">{t('noOverlapTitle')}</h2>
                    <p className="text-sm text-pl-muted">{t('noOverlapDesc')}</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
                      <ReadOnlyCalendarGrid
                        state={selection.boardA.state}
                        title={`${t('boardALabel')}: ${selection.boardA.name}`}
                      />
                      <ReadOnlyCalendarGrid
                        state={selection.boardBState}
                        title={`${t('boardBLabel')}: ${selection.boardBName}`}
                      />
                    </div>

                    <div className="border-t border-border dark:border-border-dark pt-8">
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                        <h2 className="text-lg font-semibold text-primary dark:text-primary-dark flex items-center gap-2">
                          <Icon name="compare" size={18} className="text-accent" />
                          {t('comparisonTitle')}
                        </h2>
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-pl-muted">
                            {new Date(comparison.overlapStart + 'T12:00:00').toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                            {' — '}
                            {new Date(comparison.overlapEnd + 'T12:00:00').toLocaleDateString(locale === 'fr' ? 'fr-FR' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                          </span>
                          <div className="flex items-center bg-page dark:bg-page-dark rounded-lg p-0.5 border border-border dark:border-border-dark">
                            <button
                              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'calendar' ? 'bg-card dark:bg-card-dark text-primary dark:text-primary-dark shadow-sm' : 'text-pl-muted hover:text-primary dark:hover:text-primary-dark'}`}
                              onClick={() => setViewMode('calendar')}
                            >
                              {t('viewCalendar')}
                            </button>
                            <button
                              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${viewMode === 'list' ? 'bg-card dark:bg-card-dark text-primary dark:text-primary-dark shadow-sm' : 'text-pl-muted hover:text-primary dark:hover:text-primary-dark'}`}
                              onClick={() => setViewMode('list')}
                            >
                              {t('viewList')}
                            </button>
                          </div>
                        </div>
                      </div>

                      {viewMode === 'calendar' && (
                        <>
                          <div className="flex flex-wrap items-center gap-4 mb-4 text-xs text-pl-muted">
                            <span className="flex items-center gap-1.5">
                              <span className="inline-block w-4 h-4 rounded border-2 border-teal-600 dark:border-teal-400" />
                              {t('legendMatch')}
                            </span>
                            <span className="flex items-center gap-1.5">
                              <span className="inline-block w-4 h-4 rounded border-2 border-dashed border-teal-600 dark:border-teal-400" />
                              {t('legendGap')}
                            </span>
                          </div>
                          <div className="max-w-3xl mx-auto">
                            <ReadOnlyCalendarGrid
                              state={comparison.state}
                              title={t('comparisonSubtitle')}
                              compareMode
                            />
                          </div>
                        </>
                      )}

                      {viewMode === 'list' && (
                        <div className="max-w-3xl mx-auto">
                          <OverlapList
                            overlaps={comparison.overlaps}
                            locale={locale}
                            sectionLabels={{
                              fullDay: calT('fullDay'),
                              morning: calT('morning'),
                              afternoon: calT('afternoon'),
                            }}
                            emptyMessage={t('noOverlaps')}
                            matchTitle={t('matchingActivities')}
                            gapTitle={t('matchingGaps')}
                          />
                        </div>
                      )}
                    </div>
                  </>
                )}
              </>
            )}
          </>
        )}
      </main>
    </div>
  )
}
