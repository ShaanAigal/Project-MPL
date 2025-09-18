"use client"

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Video, 
  Mic, 
  MicOff, 
  VideoOff, 
  Phone, 
  PhoneOff, 
  Clock, 
  User,
  AlertCircle,
  CheckCircle,
  Pause,
  Play
} from 'lucide-react'

interface InterviewData {
  candidateInfo: {
    name: string
    jobRole: string
    jobDescription?: string
    resumeFile?: File
  }
  permissionsGranted: boolean
  webcamWorking: boolean
  microphoneWorking: boolean
}

interface InterviewQuestion {
  id: number
  question: string
  type: 'technical' | 'behavioral' | 'situational'
  timeLimit: number // in minutes
}

export default function MockInterviewSession() {
  const router = useRouter()
  const [interviewData, setInterviewData] = useState<InterviewData | null>(null)
  const [isInterviewStarted, setIsInterviewStarted] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
  const [timeRemaining, setTimeRemaining] = useState(0)
  const [isRecording, setIsRecording] = useState(false)
  const [isWebcamOn, setIsWebcamOn] = useState(true)
  const [isMicOn, setIsMicOn] = useState(true)
  const [stream, setStream] = useState<MediaStream | null>(null)
  const [interviewEnded, setInterviewEnded] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)

  // Mock interview questions
  const interviewQuestions: InterviewQuestion[] = [
    {
      id: 1,
      question: "Tell me about yourself and your experience with the role you're applying for.",
      type: 'behavioral',
      timeLimit: 3
    },
    {
      id: 2,
      question: "Can you walk me through a challenging project you worked on recently? What was your approach and what did you learn?",
      type: 'behavioral',
      timeLimit: 5
    },
    {
      id: 3,
      question: "How would you handle a situation where you disagree with your team lead's technical decision?",
      type: 'situational',
      timeLimit: 4
    },
    {
      id: 4,
      question: "Describe your experience with version control systems and collaborative development workflows.",
      type: 'technical',
      timeLimit: 4
    },
    {
      id: 5,
      question: "What's your approach to debugging a complex issue in production?",
      type: 'technical',
      timeLimit: 5
    },
    {
      id: 6,
      question: "How do you stay updated with the latest technologies and industry trends?",
      type: 'behavioral',
      timeLimit: 3
    }
  ]

  // Load interview data from sessionStorage
  useEffect(() => {
    const storedData = sessionStorage.getItem('mockInterviewData')
    if (storedData) {
      setInterviewData(JSON.parse(storedData))
    } else {
      // Redirect back to onboarding if no data
      router.push('/candidate/mock-interview')
    }
  }, [router])

  // Initialize media stream
  useEffect(() => {
    if (interviewData?.permissionsGranted) {
      initializeMediaStream()
    }
  }, [interviewData])

  // Timer effect
  useEffect(() => {
    if (isInterviewStarted && !isPaused && timeRemaining > 0) {
      intervalRef.current = setInterval(() => {
        setTimeRemaining(prev => {
          if (prev <= 1) {
            handleNextQuestion()
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [isInterviewStarted, isPaused, timeRemaining])

  const initializeMediaStream = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      })
      setStream(mediaStream)
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream
      }
    } catch (error) {
      console.error('Error accessing media devices:', error)
    }
  }

  const startInterview = () => {
    setIsInterviewStarted(true)
    setIsRecording(true)
    setTimeRemaining(interviewQuestions[0].timeLimit * 60) // Convert to seconds
  }

  const pauseInterview = () => {
    setIsPaused(!isPaused)
  }

  const handleNextQuestion = () => {
    if (currentQuestionIndex < interviewQuestions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1)
      setTimeRemaining(interviewQuestions[currentQuestionIndex + 1].timeLimit * 60)
    } else {
      endInterview()
    }
  }

  const endInterview = () => {
    setIsInterviewStarted(false)
    setIsRecording(false)
    setInterviewEnded(true)
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
    }
  }

  const toggleWebcam = () => {
    if (stream) {
      const videoTrack = stream.getVideoTracks()[0]
      if (videoTrack) {
        videoTrack.enabled = !isWebcamOn
        setIsWebcamOn(!isWebcamOn)
      }
    }
  }

  const toggleMicrophone = () => {
    if (stream) {
      const audioTrack = stream.getAudioTracks()[0]
      if (audioTrack) {
        audioTrack.enabled = !isMicOn
        setIsMicOn(!isMicOn)
      }
    }
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  const getQuestionTypeColor = (type: string) => {
    switch (type) {
      case 'technical':
        return 'bg-blue-100 text-blue-700'
      case 'behavioral':
        return 'bg-green-100 text-green-700'
      case 'situational':
        return 'bg-purple-100 text-purple-700'
      default:
        return 'bg-gray-100 text-gray-700'
    }
  }

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop())
      }
    }
  }, [stream])

  if (!interviewData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading interview data...</p>
        </div>
      </div>
    )
  }

  if (interviewEnded) {
    return (
      <div className="min-h-screen bg-background p-6">
        <div className="max-w-4xl mx-auto">
          <Card className="text-center">
            <CardHeader>
              <CardTitle className="flex items-center justify-center gap-2 text-green-600">
                <CheckCircle className="h-6 w-6" />
                Interview Completed!
              </CardTitle>
              <CardDescription>
                Thank you for completing the mock interview
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Interview Summary</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="font-medium">Questions Answered</p>
                    <p className="text-2xl font-bold text-primary">{interviewQuestions.length}</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="font-medium">Total Duration</p>
                    <p className="text-2xl font-bold text-primary">~30 min</p>
                  </div>
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="font-medium">Position</p>
                    <p className="text-lg font-semibold">{interviewData.candidateInfo.jobRole}</p>
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Next Steps</h3>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Your interview recording will be analyzed by our AI</li>
                  <li>• You'll receive detailed feedback within 24 hours</li>
                  <li>• Check your email for the analysis report</li>
                  <li>• Use the feedback to improve for future interviews</li>
                </ul>
              </div>

              <div className="flex justify-center gap-4">
                <Button 
                  onClick={() => router.push('/candidate')}
                  variant="outline"
                >
                  Back to Dashboard
                </Button>
                <Button 
                  onClick={() => router.push('/candidate/mock-interview')}
                >
                  Take Another Interview
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <h1 className="text-xl font-semibold">Mock Interview Session</h1>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>{interviewData.candidateInfo.name}</span>
              <span>•</span>
              <span>{interviewData.candidateInfo.jobRole}</span>
            </div>
          </div>
          
          {isInterviewStarted && (
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4" />
                <span className="font-mono">
                  {formatTime(timeRemaining)}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={pauseInterview}
                  className="flex items-center gap-2"
                >
                  {isPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                  {isPaused ? 'Resume' : 'Pause'}
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={endInterview}
                  className="flex items-center gap-2"
                >
                  <PhoneOff className="h-4 w-4" />
                  End Interview
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Video Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Video Preview */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Video className="h-5 w-5" />
                  Video Preview
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="relative bg-muted rounded-lg overflow-hidden">
                  <video
                    ref={videoRef}
                    className="w-full h-64 object-cover"
                    muted
                    autoPlay
                    playsInline
                  />
                  {!isWebcamOn && (
                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                      <div className="text-center text-white">
                        <VideoOff className="h-12 w-12 mx-auto mb-2" />
                        <p>Camera is off</p>
                      </div>
                    </div>
                  )}
                  <div className="absolute top-2 right-2 flex items-center gap-2">
                    <div className={`px-2 py-1 rounded text-xs ${
                      isRecording ? 'bg-red-500 text-white' : 'bg-black/50 text-white'
                    }`}>
                      {isRecording ? 'REC' : 'LIVE'}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Current Question */}
            {isInterviewStarted && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Question {currentQuestionIndex + 1} of {interviewQuestions.length}</span>
                    <span className={`px-2 py-1 rounded text-xs ${getQuestionTypeColor(interviewQuestions[currentQuestionIndex].type)}`}>
                      {interviewQuestions[currentQuestionIndex].type}
                    </span>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg mb-4">
                    {interviewQuestions[currentQuestionIndex].question}
                  </p>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="h-4 w-4" />
                    <span>Time limit: {interviewQuestions[currentQuestionIndex].timeLimit} minutes</span>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Controls Sidebar */}
          <div className="space-y-6">
            {/* Interview Controls */}
            <Card>
              <CardHeader>
                <CardTitle>Interview Controls</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {!isInterviewStarted ? (
                  <Button 
                    onClick={startInterview}
                    className="w-full flex items-center gap-2 bg-green-600 hover:bg-green-700"
                  >
                    <Phone className="h-4 w-4" />
                    Start Interview
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <Button
                      variant="outline"
                      onClick={toggleWebcam}
                      className="w-full flex items-center gap-2"
                    >
                      {isWebcamOn ? <Video className="h-4 w-4" /> : <VideoOff className="h-4 w-4" />}
                      {isWebcamOn ? 'Turn Off Camera' : 'Turn On Camera'}
                    </Button>
                    
                    <Button
                      variant="outline"
                      onClick={toggleMicrophone}
                      className="w-full flex items-center gap-2"
                    >
                      {isMicOn ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
                      {isMicOn ? 'Mute Microphone' : 'Unmute Microphone'}
                    </Button>

                    <Button
                      onClick={handleNextQuestion}
                      className="w-full flex items-center gap-2"
                    >
                      Next Question
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Interview Progress */}
            <Card>
              <CardHeader>
                <CardTitle>Progress</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Questions Completed</span>
                    <span>{currentQuestionIndex} / {interviewQuestions.length}</span>
                  </div>
                  <div className="w-full bg-muted rounded-full h-2">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(currentQuestionIndex / interviewQuestions.length) * 100}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tips */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertCircle className="h-5 w-5" />
                  Tips
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="text-sm text-muted-foreground space-y-2">
                  <li>• Look directly at the camera when speaking</li>
                  <li>• Speak clearly and at a moderate pace</li>
                  <li>• Take your time to think before answering</li>
                  <li>• Use specific examples in your responses</li>
                  <li>• Ask for clarification if needed</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

