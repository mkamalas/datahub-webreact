import React from 'react';

import analytics, { EntityActionType, EventType } from '@app/analytics';
import UrlButton from '@app/entity/shared/UrlButton';
import { message } from 'antd';

import { EntityType } from '@types';

const GITHUB = 'GitHub';
// const GITLAB_LINK = 'gitlab.';
// const GITLAB = 'GitLab';
const ALLOWED_GITHUB_HOSTS = ['github.com', 'www.github.com'];

interface Props {
    externalUrl: string;
    platformName?: string;
    entityUrn: string;
    entityType?: string;
}

export default function ExternalUrlButton({ externalUrl, platformName, entityType, entityUrn }: Props) {
    function sendAnalytics() {
        analytics.event({
            type: EventType.EntityActionEvent,
            actionType: EntityActionType.ClickExternalUrl,
            entityType: entityType as EntityType,
            entityUrn,
        });
    }

    let displayedName = platformName;
    try {
        const {host} = new URL(externalUrl);
        if (ALLOWED_GITHUB_HOSTS.includes(host.toLocaleLowerCase())) {
            displayedName = GITHUB;
        }
    } catch(e: any) {
        message.error({ content: `Not a valid URL! \n ${e?.message || ''}`, duration: 3 });
    }

    return (
        <UrlButton href={externalUrl} onClick={sendAnalytics}>
            {displayedName ? `View in ${displayedName}` : 'View link'}
        </UrlButton>
    );
}
