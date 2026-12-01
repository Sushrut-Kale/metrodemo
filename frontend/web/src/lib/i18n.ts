import type { SupportedLocale } from '@/types/api';

export const LOCALE_LABELS: Record<SupportedLocale, string> = {
  en: 'English',
  mr: 'मराठी',
  hi: 'हिन्दी',
};

export const UI_COPY: Record<
  SupportedLocale,
  {
    brandTagline: string;
    heroLine1: string;
    heroLine2: string;
    heroSubtitle: string;
    discoverCta: string;
    joinCta: string;
    welcomePrefix: string;
    yellowPing: string;
    redSos: string;
    helplineNote: string;
    disclaimers: string;
  }
> = {
  en: {
    brandTagline: 'WOMEN BACKING WOMEN',
    heroLine1: 'The freedom to move.',
    heroLine2: 'The power to belong.',
    heroSubtitle:
      'An everyday community platform for independent journeys, trusted circles, verified civic observations, and consent-based assistance across Pune.',
    discoverCta: 'Explore Nirbhaya',
    joinCta: 'Join the community',
    welcomePrefix: 'Welcome back',
    yellowPing: 'Yellow Ping',
    redSos: 'Red SOS',
    helplineNote: '112 Emergency · 181 Mahila Helpline',
    disclaimers:
      'Indicators reflect documented lighting, accessibility, transit connectivity, help-point coverage, and freshness—never guaranteed safety probabilities.',
  },
  mr: {
    brandTagline: 'महिलांचा महिलांना आधार',
    heroLine1: 'मुक्तपणे फिरण्याचे स्वातंत्र्य.',
    heroLine2: 'सोबत असण्याची ताकद.',
    heroSubtitle:
      'पुण्यातील सुरक्षित प्रवास, विश्वासू मंडळे, सत्यापित नागरी नोंदी आणि संमतीवर आधारित मदतीसाठी एक दैनंदिन समुदाय मंच.',
    discoverCta: 'निर्भया पहा',
    joinCta: 'समुदायात सामील व्हा',
    welcomePrefix: 'पुन्हा स्वागत',
    yellowPing: 'यलो पिंग',
    redSos: 'रेड SOS',
    helplineNote: '११२ आपत्कालीन · १८१ महिला हेल्पलाइन',
    disclaimers:
      'निर्देशांक फक्त नोंदवलेला प्रकाश, सुलभता, वाहतूक जोडणी, मदत केंद्रे आणि ताजेपणा दर्शवतात—सुरक्षिततेची हमी देत नाहीत.',
  },
  hi: {
    brandTagline: 'महिलाओं के साथ महिलाएँ',
    heroLine1: 'स्वतंत्र चलने की आज़ादी.',
    heroLine2: 'साथ जुड़ने की ताक़त.',
    heroSubtitle:
      'पुणे में स्वतंत्र यात्रा, विश्वसनीय सर्कल, सत्यापित नागरिक रिपोर्ट और सहमति-आधारित सहायता के लिए एक सामुदायिक मंच।',
    discoverCta: 'निर्भया देखें',
    joinCta: 'समुदाय से जुड़ें',
    welcomePrefix: 'वापसी पर स्वागत',
    yellowPing: 'येलो पिंग',
    redSos: 'रेड SOS',
    helplineNote: '112 आपातकालीन · 181 महिला हेल्पलाइन',
    disclaimers:
      'संकेतक केवल दर्ज रोशनी, सुगमता, परिवहन संपर्क, सहायता केंद्र कवरेज और ताजगी दिखाते हैं—सुरक्षा की गारंटी नहीं देते।',
  },
};
