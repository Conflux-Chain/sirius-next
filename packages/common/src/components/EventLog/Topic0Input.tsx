import { useTranslation } from 'react-i18next';
import { AutoComplete, AutoCompleteProps } from '../AutoComplete';
import type { TopicOption } from './topicOptions';

interface Topic0InputProps extends Omit<AutoCompleteProps, 'options'> {
  options?: TopicOption[];
}

export function Topic0Input({
  options = [],
  value = '',
  ...props
}: Topic0InputProps) {
  const { t } = useTranslation();
  const query = value.toLowerCase();
  const matches = options.filter(
    option =>
      option.label.toLowerCase().includes(query) ||
      option.value.startsWith(query),
  );

  return (
    <AutoComplete
      {...props}
      value={value}
      options={matches}
      placeholder={options.length ? t('eventLogs.topic0Placeholder') : '0x...'}
      allowClear
      clearLabel={t('eventLogs.clearTopic0')}
      onKeyDown={event => {
        props.onKeyDown?.(event);
        // Only the Search button submits the filter, even with no matches.
        if (
          event.key === 'Enter' &&
          !event.nativeEvent.isComposing &&
          event.keyCode !== 229
        ) {
          event.preventDefault();
        }
      }}
    />
  );
}
