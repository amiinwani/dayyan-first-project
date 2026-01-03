import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageSquare, Zap, Shield, Sparkles, ArrowRight, Brain, Code, PenTool } from "lucide-react";

export default function Home() {
  const features = [
    {
      icon: <Brain className="w-8 h-8" />,
      title: "Advanced AI Reasoning",
      description: "Powered by cutting-edge AI technology for intelligent conversations and problem-solving.",
    },
    {
      icon: <Code className="w-8 h-8" />,
      title: "Code Generation",
      description: "Generate, debug, and optimize code in multiple programming languages with ease.",
    },
    {
      icon: <PenTool className="w-8 h-8" />,
      title: "Creative Writing",
      description: "From essays to poetry, get help with all your creative writing projects.",
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "Instant Answers",
      description: "Get quick, accurate answers to questions across a wide range of topics.",
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Safe & Secure",
      description: "Your conversations are private and handled with the highest security standards.",
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Lightning Fast",
      description: "Experience rapid response times for seamless conversations.",
    },
  ];

  const examplePrompts = [
    "Explain quantum computing in simple terms",
    "Write a Python function to sort a list",
    "Help me write a compelling cover letter",
    "Create a workout plan for beginners",
    "Explain the plot of Shakespeare's Hamlet",
    "Debug this JavaScript code snippet",
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      {/* Navigation */}
      <nav className="border-b border-border/40 backdrop-blur-sm bg-background/80 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center space-x-2">
              <MessageSquare className="w-8 h-8 text-primary" />
              <span className="text-xl font-bold">GraveAI</span>
            </div>
            <div className="flex items-center space-x-4">
              <Link href="/autentication/login">
                <Button variant="outline" size="sm">
                  Sign In
                </Button>
              </Link>
              <Link href="/autentication/signup">
                <Button size="sm">
                  Try GraveAI
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-20 pb-32 px-4 sm:px-6 lg:px-8">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-8">
            <Badge variant="secondary" className="mb-4">
              <Sparkles className="w-4 h-4 mr-1" />
              Powered by Advanced AI
            </Badge>
          </div>
          
          <h1 className="text-6xl sm:text-7xl lg:text-8xl font-bold mb-8 bg-gradient-to-r from-foreground to-foreground/70 bg-clip-text text-transparent leading-tight">
            Chat with AI
            <br />
            <span className="text-primary">that understands</span>
          </h1>
          
          <p className="text-xl sm:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
            Experience conversations with an AI assistant that can help you write, learn, brainstorm, and more.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center mb-16">
            <Link href="/autentication/signup">
              <Button size="lg" className="text-lg px-8 py-6 h-auto">
                Start Chatting
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </Link>
            <Link href="/autentication/login">
              <Button variant="outline" size="lg" className="text-lg px-8 py-6 h-auto">
                Sign In
              </Button>
            </Link>
          </div>

          {/* Example Prompts */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {examplePrompts.map((prompt, index) => (
              <div
                key={index}
                className="p-4 bg-card/50 border border-border/50 rounded-lg hover:bg-card/80 transition-colors cursor-pointer group"
              >
                <p className="text-sm text-muted-foreground group-hover:text-foreground transition-colors">
                  &ldquo;{prompt}&rdquo;
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl sm:text-5xl font-bold mb-6">
              Powerful AI capabilities
            </h2>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
              From creative writing to complex problem-solving, GraveAI is designed to be your intelligent companion.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <Card key={index} className="group hover:shadow-lg transition-all duration-300 border-border/50">
                <CardHeader>
                  <div className="flex items-center space-x-4">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                      {feature.icon}
                    </div>
                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <CardDescription className="text-base leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 sm:px-6 lg:px-8 bg-muted/30">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-4xl sm:text-5xl font-bold mb-6">
            Ready to start your
            <br />
            <span className="text-primary">AI conversation?</span>
          </h2>
          <p className="text-xl text-muted-foreground mb-12 max-w-2xl mx-auto">
            Join thousands of users who are already experiencing the power of intelligent AI assistance.
          </p>
          <Link href="/autentication/signup">
            <Button size="lg" className="text-lg px-12 py-6 h-auto">
              Get Started Free
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <MessageSquare className="w-6 h-6 text-primary" />
              <span className="text-lg font-semibold">GraveAI</span>
            </div>
            <p className="text-muted-foreground text-center md:text-right">
              © 2024 GraveAI. Built with intelligence and care.
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
