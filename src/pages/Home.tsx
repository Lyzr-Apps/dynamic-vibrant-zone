import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Progress } from '@/components/ui/progress'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import {
  Search,
  ChevronDown,
  ChevronRight,
  Loader2,
  Download,
  Building2,
  Users,
  TrendingUp,
  Mail,
  Phone,
  ExternalLink,
  CheckCircle,
  AlertCircle
} from 'lucide-react'
import { cn } from '@/lib/utils'

// TypeScript interfaces based on ACTUAL test response structure
interface Contact {
  name: string
  title: string
  email: string
  phone: string
  linkedin: string
  location?: string
  seniority_level?: string
}

interface Competitor {
  company_name: string
  industry: string
  description: string
  similarity_reason: string
  contact_count: number
  contacts: Contact[]
}

interface SummaryStats {
  total_competitors_found: number
  total_contacts_retrieved: number
  average_contacts_per_company: number
  industries_covered: string[]
}

interface AgentResult {
  input_company: string
  summary_stats: SummaryStats
  competitors: Competitor[]
  excel_export_notes?: string
  workflow_summary?: string
}

interface AgentResponse {
  status: 'success' | 'error'
  result: AgentResult
  metadata?: {
    agent_name: string
    timestamp: string
  }
}

// Agent ID from orchestrator
const AGENT_ID = '696105bac57d451439d4bcdc'

export default function Home() {
  const [companyName, setCompanyName] = useState('')
  const [loading, setLoading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusText, setStatusText] = useState('')
  const [response, setResponse] = useState<AgentResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [expandedRows, setExpandedRows] = useState<Set<number>>(new Set())

  const toggleRow = (index: number) => {
    const newExpanded = new Set(expandedRows)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedRows(newExpanded)
  }

  const handleSearch = async () => {
    if (!companyName.trim()) {
      setError('Please enter a company name')
      return
    }

    setLoading(true)
    setError(null)
    setResponse(null)
    setProgress(10)
    setStatusText('Discovering competitors...')

    try {
      // Simulate progress updates
      const progressInterval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 500)

      setTimeout(() => setStatusText('Enriching contacts...'), 1500)

      const result = await fetch('https://agent-prod.studio.lyzr.ai/v2/agent/chat/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          agent_id: AGENT_ID,
          message: companyName.trim(),
          user_id: 'user_' + Date.now(),
          session_id: 'session_' + Date.now()
        })
      })

      clearInterval(progressInterval)

      if (!result.ok) {
        throw new Error('Failed to fetch competitor data')
      }

      const data = await result.json()

      // Parse the response - handle both direct JSON and string responses
      let parsedResponse: AgentResponse

      if (typeof data.response === 'string') {
        try {
          parsedResponse = JSON.parse(data.response)
        } catch {
          throw new Error('Invalid response format from agent')
        }
      } else {
        parsedResponse = data.response
      }

      setResponse(parsedResponse)
      setProgress(100)
      setStatusText('Analysis complete!')

    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred')
      setProgress(0)
      setStatusText('')
    } finally {
      setLoading(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const downloadExcel = () => {
    if (!response?.result) return

    // Create CSV content with hierarchical structure
    const headers = [
      'Company Name',
      'Industry',
      'Description',
      'Similarity Reason',
      'Contact Name',
      'Title',
      'Email',
      'Phone',
      'LinkedIn',
      'Location',
      'Seniority Level'
    ]

    const rows: string[] = [headers.join(',')]

    response.result.competitors.forEach(company => {
      if (company.contacts.length === 0) {
        // Company with no contacts - just add company info
        rows.push([
          `"${company.company_name}"`,
          `"${company.industry}"`,
          `"${company.description.replace(/"/g, '""')}"`,
          `"${company.similarity_reason.replace(/"/g, '""')}"`,
          '', '', '', '', '', '', ''
        ].join(','))
      } else {
        // Company with contacts - add one row per contact
        company.contacts.forEach(contact => {
          rows.push([
            `"${company.company_name}"`,
            `"${company.industry}"`,
            `"${company.description.replace(/"/g, '""')}"`,
            `"${company.similarity_reason.replace(/"/g, '""')}"`,
            `"${contact.name || ''}"`,
            `"${contact.title || ''}"`,
            `"${contact.email || ''}"`,
            `"${contact.phone || ''}"`,
            `"${contact.linkedin || ''}"`,
            `"${contact.location || ''}"`,
            `"${contact.seniority_level || ''}"`
          ].join(','))
        })
      }
    })

    const csvContent = rows.join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    const url = URL.createObjectURL(blob)

    link.setAttribute('href', url)
    link.setAttribute('download', `competitor_analysis_${response.result.input_company}_${new Date().toISOString().split('T')[0]}.csv`)
    link.style.visibility = 'hidden'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header */}
      <header className="bg-[#1a365d] text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Building2 className="h-8 w-8" />
            <h1 className="text-2xl font-bold">CompetitorHQ</h1>
          </div>
          <div className="text-sm text-slate-300">Business Intelligence Platform</div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Input Card */}
        <Card className="mb-8 shadow-xl border-0">
          <CardHeader className="text-center pb-4">
            <CardTitle className="text-3xl text-slate-800">
              Discover Your Competitive Landscape
            </CardTitle>
            <CardDescription className="text-base mt-2">
              Get comprehensive competitor intelligence and key contact information in seconds
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-3 max-w-2xl mx-auto">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-slate-400" />
                <Input
                  type="text"
                  placeholder="Enter company name (e.g., Salesforce, Stripe, Notion)"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  onKeyPress={handleKeyPress}
                  disabled={loading}
                  className="pl-10 h-12 text-base"
                />
              </div>
              <Button
                onClick={handleSearch}
                disabled={loading}
                className="h-12 px-8 text-base font-semibold bg-[#38a169] hover:bg-[#2f855a] text-white"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <Search className="h-5 w-5 mr-2" />
                    Find Competitors & Contacts
                  </>
                )}
              </Button>
            </div>

            {/* Loading State */}
            {loading && (
              <div className="mt-6 max-w-2xl mx-auto">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-slate-700">{statusText}</span>
                  <span className="text-sm text-slate-500">{progress}%</span>
                </div>
                <Progress value={progress} className="h-2" />
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="mt-6 max-w-2xl mx-auto">
                <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-lg p-4">
                  <AlertCircle className="h-5 w-5 flex-shrink-0" />
                  <p className="text-sm font-medium">{error}</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Results Section */}
        {response?.result && (
          <>
            {/* Summary Stats */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
              <Card className="border-0 shadow-lg bg-white">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 font-medium">Competitors Found</p>
                      <p className="text-3xl font-bold text-[#1a365d] mt-1">
                        {response.result.summary_stats.total_competitors_found}
                      </p>
                    </div>
                    <Building2 className="h-10 w-10 text-[#1a365d] opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg bg-white">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 font-medium">Contacts Retrieved</p>
                      <p className="text-3xl font-bold text-[#38a169] mt-1">
                        {response.result.summary_stats.total_contacts_retrieved}
                      </p>
                    </div>
                    <Users className="h-10 w-10 text-[#38a169] opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg bg-white">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 font-medium">Avg Contacts/Company</p>
                      <p className="text-3xl font-bold text-slate-700 mt-1">
                        {response.result.summary_stats.average_contacts_per_company.toFixed(1)}
                      </p>
                    </div>
                    <TrendingUp className="h-10 w-10 text-slate-700 opacity-20" />
                  </div>
                </CardContent>
              </Card>

              <Card className="border-0 shadow-lg bg-white">
                <CardContent className="pt-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-600 font-medium">Industries</p>
                      <div className="flex gap-1 mt-2 flex-wrap">
                        {response.result.summary_stats.industries_covered.map((industry, i) => (
                          <Badge key={i} variant="secondary" className="text-xs">
                            {industry}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Download Section */}
            <div className="mb-6 flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-bold text-slate-800">
                  Competitor Analysis for {response.result.input_company}
                </h2>
                <p className="text-sm text-slate-600 mt-1">
                  {response.result.competitors.length} companies with detailed intelligence
                </p>
              </div>
              <Button
                onClick={downloadExcel}
                variant="outline"
                className="h-10 px-6 border-[#38a169] text-[#38a169] hover:bg-[#38a169] hover:text-white"
              >
                <Download className="h-4 w-4 mr-2" />
                Download Excel Report
              </Button>
            </div>

            {/* Workflow Summary Alert (if present) */}
            {response.result.workflow_summary && (
              <div className="mb-6">
                <div className="flex items-start gap-3 bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <CheckCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-blue-900 mb-1">Workflow Status</p>
                    <p className="text-sm text-blue-800">{response.result.workflow_summary}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Results Table */}
            <Card className="border-0 shadow-xl bg-white">
              <CardContent className="p-0">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-slate-50 hover:bg-slate-50">
                      <TableHead className="w-12"></TableHead>
                      <TableHead className="font-semibold text-slate-700">Company</TableHead>
                      <TableHead className="font-semibold text-slate-700">Industry</TableHead>
                      <TableHead className="font-semibold text-slate-700">Description</TableHead>
                      <TableHead className="font-semibold text-slate-700 text-center">Contacts</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {response.result.competitors.map((competitor, index) => (
                      <Collapsible
                        key={index}
                        open={expandedRows.has(index)}
                        onOpenChange={() => toggleRow(index)}
                        asChild
                      >
                        <>
                          {/* Parent Row - Company */}
                          <CollapsibleTrigger asChild>
                            <TableRow
                              className={cn(
                                "cursor-pointer hover:bg-slate-50 transition-colors",
                                expandedRows.has(index) && "bg-slate-50"
                              )}
                            >
                              <TableCell>
                                {expandedRows.has(index) ? (
                                  <ChevronDown className="h-4 w-4 text-slate-600" />
                                ) : (
                                  <ChevronRight className="h-4 w-4 text-slate-600" />
                                )}
                              </TableCell>
                              <TableCell className="font-semibold text-slate-900">
                                {competitor.company_name}
                              </TableCell>
                              <TableCell>
                                <Badge variant="secondary" className="text-xs">
                                  {competitor.industry}
                                </Badge>
                              </TableCell>
                              <TableCell className="max-w-md">
                                <p className="text-sm text-slate-700 line-clamp-2">
                                  {competitor.description}
                                </p>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge
                                  variant={competitor.contact_count > 0 ? "default" : "outline"}
                                  className={cn(
                                    "text-xs",
                                    competitor.contact_count > 0 && "bg-[#38a169] hover:bg-[#2f855a]"
                                  )}
                                >
                                  {competitor.contact_count} contacts
                                </Badge>
                              </TableCell>
                            </TableRow>
                          </CollapsibleTrigger>

                          {/* Collapsible Content - Company Details & Contacts */}
                          <CollapsibleContent asChild>
                            <TableRow className="bg-slate-50/50">
                              <TableCell colSpan={5} className="p-6">
                                <div className="space-y-4">
                                  {/* Similarity Reason */}
                                  <div className="bg-white rounded-lg p-4 border border-slate-200">
                                    <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-2">
                                      Why Similar to {response.result.input_company}
                                    </p>
                                    <p className="text-sm text-slate-700">
                                      {competitor.similarity_reason}
                                    </p>
                                  </div>

                                  {/* Contacts Section */}
                                  {competitor.contacts.length > 0 ? (
                                    <div className="bg-white rounded-lg border border-slate-200 overflow-hidden">
                                      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200">
                                        <h4 className="text-sm font-semibold text-slate-700 flex items-center gap-2">
                                          <Users className="h-4 w-4" />
                                          Key Contacts ({competitor.contacts.length})
                                        </h4>
                                      </div>
                                      <div className="divide-y divide-slate-200">
                                        {competitor.contacts.map((contact, cIndex) => (
                                          <div key={cIndex} className="p-4 hover:bg-slate-50 transition-colors">
                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                              <div>
                                                <p className="font-semibold text-slate-900">
                                                  {contact.name}
                                                </p>
                                                <p className="text-sm text-slate-600 mt-0.5">
                                                  {contact.title}
                                                </p>
                                                {contact.seniority_level && (
                                                  <Badge variant="outline" className="text-xs mt-2">
                                                    {contact.seniority_level}
                                                  </Badge>
                                                )}
                                              </div>
                                              <div className="space-y-2">
                                                {contact.email && (
                                                  <div className="flex items-center gap-2 text-sm">
                                                    <Mail className="h-4 w-4 text-slate-400" />
                                                    <a
                                                      href={`mailto:${contact.email}`}
                                                      className="text-[#1a365d] hover:underline"
                                                    >
                                                      {contact.email}
                                                    </a>
                                                  </div>
                                                )}
                                                {contact.phone && (
                                                  <div className="flex items-center gap-2 text-sm">
                                                    <Phone className="h-4 w-4 text-slate-400" />
                                                    <span className="text-slate-700">{contact.phone}</span>
                                                  </div>
                                                )}
                                                {contact.linkedin && (
                                                  <div className="flex items-center gap-2 text-sm">
                                                    <ExternalLink className="h-4 w-4 text-slate-400" />
                                                    <a
                                                      href={contact.linkedin}
                                                      target="_blank"
                                                      rel="noopener noreferrer"
                                                      className="text-[#1a365d] hover:underline"
                                                    >
                                                      LinkedIn Profile
                                                    </a>
                                                  </div>
                                                )}
                                              </div>
                                            </div>
                                          </div>
                                        ))}
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="bg-white rounded-lg border border-slate-200 p-6 text-center">
                                      <Users className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                                      <p className="text-sm text-slate-500">
                                        No contact information available for this company
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        </>
                      </Collapsible>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </>
        )}

        {/* Empty State (when no search has been performed) */}
        {!loading && !response && !error && (
          <Card className="border-0 shadow-xl bg-white">
            <CardContent className="py-16 text-center">
              <Building2 className="h-16 w-16 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-slate-700 mb-2">
                Ready to Analyze Your Competition
              </h3>
              <p className="text-slate-500 max-w-md mx-auto">
                Enter a company name above to discover their competitors and get detailed contact information for key decision-makers.
              </p>
            </CardContent>
          </Card>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-[#1a365d] text-slate-300 mt-16">
        <div className="max-w-7xl mx-auto px-6 py-6">
          <div className="flex justify-between items-center">
            <p className="text-sm">
              CompetitorHQ - Powered by AI-driven competitive intelligence
            </p>
            <p className="text-sm text-slate-400">
              2026 All rights reserved
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
