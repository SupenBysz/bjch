import type { ReactNode } from 'react';
import { Box, Group, Text } from '@mantine/core';

interface MobileSectionTitleProps {
  icon?: ReactNode;
  title: string;
  action?: ReactNode;
  className?: string;
}

export function MobileSectionTitle({
  icon,
  title,
  action,
  className = ''
}: MobileSectionTitleProps) {
  return (
    <Group
      justify="space-between"
      align="center"
      gap="sm"
      wrap="nowrap"
      className={['mobile-section-title', className].filter(Boolean).join(' ')}
    >
      <Group gap={8} wrap="nowrap" className="mobile-section-title__main">
        {icon ? (
          <Box className="mobile-section-title__icon" aria-hidden="true">
            {icon}
          </Box>
        ) : null}
        <Text component="span" className="mobile-section-title__title">
          {title}
        </Text>
      </Group>

      {action ? <Box className="mobile-section-title__action">{action}</Box> : null}
    </Group>
  );
}

export default MobileSectionTitle;
