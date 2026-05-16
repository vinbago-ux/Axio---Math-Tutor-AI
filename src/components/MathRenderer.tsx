import ReactMarkdown from 'react-markdown';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import { cn } from '../lib/utils';
import 'katex/dist/katex.min.css';

interface MathRendererProps {
  math: string;
  block?: boolean;
  className?: string;
}

export function MathRenderer({ math, block = false, className }: MathRendererProps) {
  return (
    <div className={cn(
      "axio-math-content", 
      block && "flex flex-col items-center text-center w-full",
      className
    )}>
      <ReactMarkdown 
        remarkPlugins={[remarkMath]} 
        rehypePlugins={[rehypeKatex]}
      >
        {math}
      </ReactMarkdown>
    </div>
  );
}
