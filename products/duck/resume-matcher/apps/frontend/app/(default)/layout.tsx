import { ResumePreviewProvider } from '@/components/common/resume_previewer_context';
import { StatusCacheProvider } from '@/lib/context/status-cache';
import { LanguageProvider } from '@/lib/context/language-context';
import { LocalizedErrorBoundary } from '@/components/common/error-boundary';
import { MotionProvider } from '@/components/common/motion-provider';
import { EffectsProvider } from '@/lib/context/effects-context';
import { BlockDissolveProvider } from '@/components/effects/block-dissolve-provider';
import { LazyToaster } from '@/components/ui/lazy-toaster';
import { SecretJBoundary } from '@/components/common/secretj-boundary';

export default function DefaultLayout({ children }: { children: React.ReactNode }) {
  return (
    <SecretJBoundary><StatusCacheProvider>
      <LanguageProvider>
        <ResumePreviewProvider>
          <LocalizedErrorBoundary>
            <MotionProvider>
              <EffectsProvider>
                <BlockDissolveProvider>
                  <main className="min-h-screen flex flex-col">
                    {process.env.NEXT_PUBLIC_SECRETJ_DUCK === 'true' && (
                      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-b" style={{background:'#f7f5ef',color:'#30291d'}}>
                        <a href="/duck.html" className="font-bold">Secret J. / Duck</a>
                        <nav className="flex flex-wrap gap-4 text-sm"><a href="/duck.html#applications">Application tracker</a><a href="/#saved">Saved jobs</a><a href="/#cv">CV Holder</a></nav>
                      </div>
                    )}
                    {children}
                  </main>
                </BlockDissolveProvider>
              </EffectsProvider>
            </MotionProvider>
          </LocalizedErrorBoundary>
        </ResumePreviewProvider>
        <LazyToaster />
      </LanguageProvider>
    </StatusCacheProvider></SecretJBoundary>
  );
}
