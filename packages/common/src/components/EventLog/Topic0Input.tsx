import { useTranslation } from 'react-i18next';
import { AutoComplete, AutoCompleteProps } from '../AutoComplete';
import type { TopicOption } from './topicOptions';

interface Topic0InputProps
  extends Omit<
    AutoCompleteProps,
    'options' | 'filterOption' | 'preventEnterSubmit'
  > {
  options?: TopicOption[];
}

export function Topic0Input({ options = [], ...props }: Topic0InputProps) {
  const { t } = useTranslation();

  return (
    <AutoComplete
      placeholder={options.length ? t('eventLogs.topic0Placeholder') : '0x...'}
      allowClear
      clearLabel={t('eventLogs.clearTopic0')}
      {...props}
      options={options}
      filterOption={(option, text) => {
        const query = text.toLowerCase();
        return (
          String(option.label).toLowerCase().includes(query) ||
          option.value.startsWith(query)
        );
      }}
      preventEnterSubmit
    />
  );
}
