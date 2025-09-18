"use client"

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import * as z from 'zod'
import { useMutation } from '@tanstack/react-query'
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar'
import 'react-circular-progressbar/dist/styles.css'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { 
  Upload, 
  FileText, 
  Briefcase, 
  File, 
  X, 
  CheckCircle, 
  XCircle, 
  AlertCircle,
  Loader2,
  Star,
  TrendingUp,
  Target,
  Lightbulb
} from 'lucide-react'

// Zod schema for form validation
const resumeUploadSchema = z.object({
  jobRole: z.string().optional(),
  jobDescription: z.string().optional(),
  resumeFile: z
    .any()
    .refine((file) => file && typeof file === 'object' && 'name' in file && 'size' in file && 'type' in file, {
      message: 'Please select a file',
    })
    .refine((file) => file && file.size <= 10 * 1024 * 1024, {
      message: 'File size must be less than 10MB',
    })
    .refine((file) => file && (file.type === 'application/pdf' || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'), {
      message: 'Only PDF and DOCX files are allowed',
    }),
})

type ResumeUploadForm = z.infer<typeof resumeUploadSchema>

interface AnalysisResult {
  score: number
  atsScore: number
  toneScore: number
  contentScore: number
  structureScore: number
  skillsScore: number
  toneDetails: {
    checks: string[]
    warnings: string[]
  }
  contentDetails: {
    checks: string[]
    warnings: string[]
  }
  structureDetails: {
    checks: string[]
    warnings: string[]
  }
  skillsDetails: {
    checks: string[]
    warnings: string[]
  }
}

interface AnalysisRequest {
  resumeFile: File
  jobRole?: string
  jobDescription?: string
}

// API function for resume analysis
const analyzeResume = async (data: AnalysisRequest): Promise<AnalysisResult> => {
  const formData = new FormData()
  formData.append('resumeFile', data.resumeFile)
  if (data.jobRole) {
    formData.append('jobRole', data.jobRole)
  }
  if (data.jobDescription) {
    formData.append('jobDescription', data.jobDescription)
  }

  console.log('Sending request to API with file:', data.resumeFile.name)

  const response = await fetch('/api/ats/analyze', {
    method: 'POST',
    body: formData,
  })

  console.log('Response status:', response.status)

  if (!response.ok) {
    const errorText = await response.text()
    console.error('API Error Response:', errorText)
    
    let errorData
    try {
      errorData = JSON.parse(errorText)
    } catch {
      errorData = { error: errorText }
    }
    
    throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`)
  }

  const result = await response.json()
  console.log('API Success Response:', result)

  if (!result.success || !result.analysis) {
    throw new Error('Invalid response from server')
  }

  return result.analysis
}

// Helper function to get color based on score
const getScoreColor = (score: number) => {
  if (score >= 75) return '#10b981' // green
  if (score >= 50) return '#f59e0b' // yellow
  return '#ef4444' // red
}

// Helper function to get score description
const getScoreDescription = (score: number) => {
  if (score >= 90) return 'Excellent'
  if (score >= 75) return 'Good'
  if (score >= 50) return 'Fair'
  return 'Needs Improvement'
}

export default function ATSResumeAnalyzer() {
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [selectedFileName, setSelectedFileName] = useState<string>('')
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set())

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<ResumeUploadForm>({
    resolver: zodResolver(resumeUploadSchema),
  })

  const selectedFile = watch('resumeFile')

  // TanStack Query mutation
  const analysisMutation = useMutation({
    mutationFn: analyzeResume,
    onSuccess: () => {
      setIsDialogOpen(false)
      reset()
      setSelectedFileName('')
    },
  })

  // Toggle accordion section
  const toggleSection = (sectionName: string) => {
    setExpandedSections(prev => {
      const newSet = new Set(prev)
      if (newSet.has(sectionName)) {
        newSet.delete(sectionName)
      } else {
        newSet.add(sectionName)
      }
      return newSet
    })
  }

  // Handle file selection
  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Check file type
      if (!file.type.includes('pdf') && !file.type.includes('wordprocessingml')) {
        alert('Please select a PDF or DOCX file only.')
        event.target.value = ''
        setSelectedFileName('')
        setValue('resumeFile', undefined as any)
        return
      }
      
      // Check file size (10MB limit)
      if (file.size > 10 * 1024 * 1024) {
        alert('File size must be less than 10MB.')
        event.target.value = ''
        setSelectedFileName('')
        setValue('resumeFile', undefined as any)
        return
      }

      setSelectedFileName(file.name)
      setValue('resumeFile', file)
    }
  }

  // Clear selected file
  const clearSelectedFile = () => {
    setSelectedFileName('')
    setValue('resumeFile', undefined as any)
    // Reset the file input
    const fileInput = document.getElementById('resumeFile') as HTMLInputElement
    if (fileInput) {
      fileInput.value = ''
    }
  }

  const onSubmit = async (data: ResumeUploadForm) => {
    analysisMutation.mutate({
      resumeFile: data.resumeFile,
      jobRole: data.jobRole,
      jobDescription: data.jobDescription,
    })
  }

  const handleDialogClose = () => {
    setIsDialogOpen(false)
    reset()
    setSelectedFileName('')
    analysisMutation.reset()
  }

  return (
    <div className="p-6">
      {/* Page Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">
          ATS Resume Analyzer
        </h1>
        <p className="text-muted-foreground">
          Optimize your resume for Applicant Tracking Systems with AI-powered analysis
        </p>
      </div>

      {/* Centered Card */}
      <div className="flex justify-center">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              ATS Resume Analyzer
            </CardTitle>
            <CardDescription>
              Upload your resume to analyze its ATS compatibility and get optimization suggestions
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="text-center py-8">
              <div className="text-muted-foreground">
                <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-8 h-8" />
                </div>
                <p className="text-lg font-medium mb-2">Upload Your Resume</p>
                <p className="text-sm mb-6">
                  Get detailed analysis and optimization suggestions for your resume
                </p>
                
                {/* Upload Button */}
                <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                  <DialogTrigger asChild>
                    <Button className="flex items-center gap-2">
                      <Upload className="h-4 w-4" />
                      Upload Your Resume
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Resume Analysis</DialogTitle>
                      <DialogDescription>
                        Upload your resume and optionally provide job details for targeted analysis
                      </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                      {/* Job Role */}
                      <div className="space-y-2">
                        <Label htmlFor="jobRole">Job Role (Optional)</Label>
                        <div className="relative">
                          <Briefcase className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="jobRole"
                            placeholder="e.g., Senior Software Engineer"
                            className="pl-10"
                            {...register('jobRole')}
                          />
                        </div>
                        {errors.jobRole && (
                          <p className="text-sm text-red-600">{errors.jobRole.message?.toString()}</p>
                        )}
                      </div>

                      {/* Job Description */}
                      <div className="space-y-2">
                        <Label htmlFor="jobDescription">Job Description (Optional)</Label>
                        <Textarea
                          id="jobDescription"
                          placeholder="Paste the job description here for targeted analysis..."
                          className="min-h-[100px]"
                          {...register('jobDescription')}
                        />
                        {errors.jobDescription && (
                          <p className="text-sm text-red-600">{errors.jobDescription.message?.toString()}</p>
                        )}
                      </div>

                      {/* Resume Upload */}
                      <div className="space-y-2">
                        <Label htmlFor="resumeFile">Upload Resume *</Label>
                        <div className="relative">
                          <File className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input
                            id="resumeFile"
                            type="file"
                            accept=".pdf,.docx"
                            className="pl-10 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground hover:file:bg-accent"
                            onChange={handleFileChange}
                          />
                        </div>
                        
                        {/* Selected File Display */}
                        {selectedFileName && (
                          <div className="flex items-center justify-between p-3 bg-muted rounded-md">
                            <div className="flex items-center space-x-2">
                              <File className="h-4 w-4 text-primary" />
                              <span className="text-sm font-medium">{selectedFileName}</span>
                              {selectedFile && (
                                <span className="text-xs text-muted-foreground">
                                  ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                                </span>
                              )}
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={clearSelectedFile}
                              className="h-6 w-6 p-0"
                            >
                              <X className="h-3 w-3" />
                            </Button>
                          </div>
                        )}
                        
                        {errors.resumeFile && (
                          <p className="text-sm text-red-600">{errors.resumeFile.message?.toString()}</p>
                        )}
                        <p className="text-xs text-muted-foreground">
                          PDF and DOCX files accepted, max 10MB
                        </p>
                      </div>

                      {/* Error Display */}
                      {analysisMutation.error && (
                        <div className="p-3 bg-red-50 border border-red-200 rounded-md">
                          <div className="flex items-center gap-2">
                            <AlertCircle className="h-4 w-4 text-red-500" />
                            <p className="text-sm text-red-600">{analysisMutation.error.message}</p>
                          </div>
                        </div>
                      )}

                      <DialogFooter>
                        <Button
                          type="button"
                          variant="outline"
                          onClick={handleDialogClose}
                          disabled={analysisMutation.isPending}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={analysisMutation.isPending || !selectedFileName}
                          className="flex items-center gap-2"
                        >
                          {analysisMutation.isPending ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              Analyzing...
                            </>
                          ) : (
                            <>
                              <FileText className="h-4 w-4" />
                              Analyze Resume
                            </>
                          )}
                        </Button>
                      </DialogFooter>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Analysis Results */}
      {(analysisMutation.data || analysisMutation.isPending) && (
        <div className="mt-8">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Resume Analysis Results
              </CardTitle>
              <CardDescription>
                Your resume analysis and optimization suggestions
              </CardDescription>
            </CardHeader>
            <CardContent>
              {analysisMutation.isPending ? (
                <div className="text-center py-12">
                  <Loader2 className="h-12 w-12 animate-spin mx-auto mb-4 text-primary" />
                  <h3 className="text-lg font-semibold mb-2">Analyzing your resume...</h3>
                  <p className="text-muted-foreground">
                    Our AI is evaluating your resume for ATS compatibility and optimization opportunities
                  </p>
                </div>
              ) : (
                <>
                  {/* Overall Scores */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
                    {/* Overall Resume Score */}
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto mb-4">
                        <CircularProgressbar
                          value={analysisMutation.data?.score || 0}
                          text={`${analysisMutation.data?.score || 0}%`}
                          styles={buildStyles({
                            pathColor: getScoreColor(analysisMutation.data?.score || 0),
                            textColor: getScoreColor(analysisMutation.data?.score || 0),
                            trailColor: '#e5e7eb',
                            strokeLinecap: 'round',
                          })}
                        />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-1">Overall Score</h3>
                      <p className="text-sm text-muted-foreground mb-1">
                        {getScoreDescription(analysisMutation.data?.score || 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Resume quality assessment
                      </p>
                    </div>
                    
                    {/* ATS Score */}
                    <div className="text-center">
                      <div className="w-32 h-32 mx-auto mb-4">
                        <CircularProgressbar
                          value={analysisMutation.data?.atsScore || 0}
                          text={`${analysisMutation.data?.atsScore || 0}%`}
                          styles={buildStyles({
                            pathColor: getScoreColor(analysisMutation.data?.atsScore || 0),
                            textColor: getScoreColor(analysisMutation.data?.atsScore || 0),
                            trailColor: '#e5e7eb',
                            strokeLinecap: 'round',
                          })}
                        />
                      </div>
                      <h3 className="text-lg font-semibold text-foreground mb-1">ATS Compatibility</h3>
                      <p className="text-sm text-muted-foreground mb-1">
                        {getScoreDescription(analysisMutation.data?.atsScore || 0)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Applicant Tracking System optimization
                      </p>
                    </div>
                  </div>

                  {/* Section Scores */}
                  <div className="space-y-4 mb-8">
                    <h3 className="text-lg font-semibold">Detailed Analysis</h3>
                    {Object.entries({
                      'Tone & Style': { score: analysisMutation.data?.toneScore, details: analysisMutation.data?.toneDetails },
                      'Content': { score: analysisMutation.data?.contentScore, details: analysisMutation.data?.contentDetails },
                      'Structure': { score: analysisMutation.data?.structureScore, details: analysisMutation.data?.structureDetails },
                      'Skills': { score: analysisMutation.data?.skillsScore, details: analysisMutation.data?.skillsDetails },
                    }).map(([category, { score, details }]) => (
                      <div key={category} className="border rounded-lg overflow-hidden">
                        {/* Accordion Header */}
                        <div 
                          className="flex items-center justify-between p-4 bg-muted/30 hover:bg-muted/50 cursor-pointer transition-colors"
                          onClick={() => toggleSection(category)}
                        >
                          <div className="flex items-center space-x-3">
                            <h4 className="font-semibold text-foreground">{category}</h4>
                            <div className="flex items-center space-x-2">
                              <span className="text-sm text-muted-foreground">Score:</span>
                              <span className={`text-lg font-bold ${
                                (score || 0) >= 75 ? 'text-green-600' : 
                                (score || 0) >= 50 ? 'text-yellow-600' : 'text-red-600'
                              }`}>
                                {score}/100
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <div className={`w-3 h-3 rounded-full ${
                              (score || 0) >= 75 ? 'bg-green-500' : 
                              (score || 0) >= 50 ? 'bg-yellow-500' : 'bg-red-500'
                            }`} />
                            <svg 
                              className={`w-5 h-5 text-muted-foreground transition-transform ${
                                expandedSections.has(category) ? 'rotate-180' : ''
                              }`} 
                              fill="none" 
                              stroke="currentColor" 
                              viewBox="0 0 24 24"
                            >
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </div>
                        </div>

                        {/* Accordion Content */}
                        {expandedSections.has(category) && details && (
                          <div className="p-4 border-t bg-card">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Strengths */}
                              <div>
                                <h5 className="text-sm font-semibold text-green-600 mb-3 flex items-center">
                                  <CheckCircle className="w-4 h-4 mr-2" />
                                  Strengths
                                </h5>
                                <ul className="space-y-2">
                                  {details.checks.map((check, index) => (
                                    <li key={index} className="flex items-start space-x-2">
                                      <span className="text-green-500 mt-1">•</span>
                                      <span className="text-sm text-muted-foreground">{check}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              {/* Areas for Improvement */}
                              <div>
                                <h5 className="text-sm font-semibold text-red-600 mb-3 flex items-center">
                                  <XCircle className="w-4 h-4 mr-2" />
                                  Areas for Improvement
                                </h5>
                                <ul className="space-y-2">
                                  {details.warnings.map((warning, index) => (
                                    <li key={index} className="flex items-start space-x-2">
                                      <span className="text-red-500 mt-1">•</span>
                                      <span className="text-sm text-muted-foreground">{warning}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Summary and Recommendations */}
                  <div className="space-y-6">
                    {/* Overall Assessment */}
                    <div className="p-4 bg-muted/30 rounded-lg">
                      <h4 className="font-semibold text-foreground mb-2 flex items-center">
                        <Star className="h-4 w-4 mr-2" />
                        Overall Assessment
                      </h4>
                      <p className="text-sm text-muted-foreground">
                        {analysisMutation.data?.score && analysisMutation.data.score >= 75 
                          ? "Excellent resume! Your document is well-optimized for ATS systems and presents your qualifications effectively."
                          : analysisMutation.data?.score && analysisMutation.data.score >= 50
                          ? "Good resume with room for improvement. Focus on the areas highlighted above to enhance your ATS compatibility."
                          : "Your resume needs significant improvements. Consider the suggestions above to better align with ATS requirements and job market standards."
                        }
                      </p>
                    </div>

                    {/* Key Strengths */}
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <h4 className="font-semibold text-green-800 mb-3 flex items-center">
                        <TrendingUp className="h-4 w-4 mr-2" />
                        Key Strengths
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {analysisMutation.data && Object.entries({
                          'Tone & Style': analysisMutation.data.toneDetails.checks,
                          'Content': analysisMutation.data.contentDetails.checks,
                          'Structure': analysisMutation.data.structureDetails.checks,
                          'Skills': analysisMutation.data.skillsDetails.checks,
                        }).map(([category, checks]) => (
                          <div key={category}>
                            <h5 className="text-sm font-medium text-green-700 mb-1">{category}</h5>
                            <ul className="space-y-1">
                              {checks.slice(0, 2).map((check, index) => (
                                <li key={index} className="text-xs text-green-600 flex items-start">
                                  <span className="text-green-500 mr-1">•</span>
                                  <span>{check}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Areas for Improvement */}
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <h4 className="font-semibold text-red-800 mb-3 flex items-center">
                        <AlertCircle className="h-4 w-4 mr-2" />
                        Areas for Improvement
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {analysisMutation.data && Object.entries({
                          'Tone & Style': analysisMutation.data.toneDetails.warnings,
                          'Content': analysisMutation.data.contentDetails.warnings,
                          'Structure': analysisMutation.data.structureDetails.warnings,
                          'Skills': analysisMutation.data.skillsDetails.warnings,
                        }).map(([category, warnings]) => (
                          <div key={category}>
                            <h5 className="text-sm font-medium text-red-700 mb-1">{category}</h5>
                            <ul className="space-y-1">
                              {warnings.slice(0, 2).map((warning, index) => (
                                <li key={index} className="text-xs text-red-600 flex items-start">
                                  <span className="text-red-500 mr-1">•</span>
                                  <span>{warning}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Action Items */}
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                      <h4 className="font-semibold text-blue-800 mb-3 flex items-center">
                        <Lightbulb className="h-4 w-4 mr-2" />
                        Recommended Actions
                      </h4>
                      <div className="space-y-2">
                        <div className="text-sm text-blue-700">
                          <p className="font-medium mb-2">Priority Actions:</p>
                          <ul className="space-y-1">
                            <li className="flex items-start">
                              <span className="text-blue-500 mr-2">1.</span>
                              <span>Focus on improving the lowest scoring areas first</span>
                            </li>
                            <li className="flex items-start">
                              <span className="text-blue-500 mr-2">2.</span>
                              <span>Ensure all sections have clear, quantifiable achievements</span>
                            </li>
                            <li className="flex items-start">
                              <span className="text-blue-500 mr-2">3.</span>
                              <span>Use industry-specific keywords throughout your resume</span>
                            </li>
                            <li className="flex items-start">
                              <span className="text-blue-500 mr-2">4.</span>
                              <span>Keep formatting consistent and ATS-friendly</span>
                            </li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}