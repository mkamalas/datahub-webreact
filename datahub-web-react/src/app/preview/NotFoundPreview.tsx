import React from 'react'
import { Empty, Typography } from 'antd';
import styled from 'styled-components/macro';
import { EntityType } from '../../types.generated';
import { IconStyleType } from '../entity/Entity';
import useEntityRegistry from '../useEntityRegistry';

const PreviewContainer = styled.div`
    display: flex;
    width: 100%;
    min-width: 100%;
    align-items: center;
    background-color: white;
    border-radius: 5px;
    margin: 0 auto 8px auto;
    box-shadow: 0px 1px 3px 0px rgba(0, 0, 0, 0.25);
    padding: 8px 16px;
    border-bottom: 1px solid #d9d9d9;
`;

const TitleContainer = styled.div`
    margin-bottom: 5px;
    padding: 8px;
    line-height: 30px;
    width: 100%;

    .entityCount {
        margin-bottom: 2px;
    }
`;

const PlatformContentWrapper = styled.div`
    display: flex;
    align-items: center;
    margin: 0 8px 6px 0;
    flex-wrap: nowrap;
    flex: 1;
`;

const LogoIcon = styled.span`
    display: flex;
    gap: 4px;
    margin-right: 8px;
`;

const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 900;
    color: 000000D9 !important;
    white-space: nowrap;
    font-family: 'Enterprise Sans VF';
    display: flex;
    align-items: center;
`;

const Heading = styled.div`
    overflow: hidden;
    color: rgba(0, 0, 0, 0.85);
    text-overflow: ellipsis;
    font-family: 'Enterprise Sans VF';
    font-size: 16px;
    font-style: normal;
    font-weight: 700;
    line-height: 24px;
`;
const Body = styled.div`
    color: rgba(0, 0, 0, 0.85);
    font-family: 'Enterprise Sans VF';
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 22px;
`;

type NotFoundProps = {
    entityType: EntityType;
    title?: string;
    subtitle?: string;
    suggestion?: string | JSX.Element;
};

const NotFoundPreview = ({ entityType, title, subtitle, suggestion }: NotFoundProps) => {
    const entityRegistry = useEntityRegistry();
    let heading = '';
    let subheading = '';
    let suggest: string | JSX.Element = '';

    switch (entityType) {
        case EntityType.DataAsset:
            heading = title || 'No Data Assets found.';
            subheading = subtitle || 'The selected Domain/Subdomain has no Data Assets associated.';
            suggest = suggestion || (
                <>
                    You can suggest a Data Asset{' '}
                    <a
                        style={{ color: '#0066F5', fontWeight: 800 }}
                        target="_blank"
                        href="https://forms.office.com/r/WYr1fqDwVX" rel="noreferrer"
                    >
                        here {'>'}
                    </a>
                </>
            );
            break;
        case EntityType.DataProduct:
            heading = title || 'No Data Products found.';
            subheading = subtitle || 'The selected Domain/Subdomain has no Data Products associated.';
            suggest = suggestion || (
                <>
                    You can suggest a Data Product{' '}
                    <a
                        style={{ color: '#0066F5', fontWeight: 800 }}
                        target="_blank"
                        href="https://forms.office.com/r/WYr1fqDwVX" rel="noreferrer"
                    >
                        here {'>'}
                    </a>
                </>
            );
            break;
        default:
            break;
    }

    return (
        <PreviewContainer>
            <TitleContainer>
                <PlatformContentWrapper>
                    <LogoIcon>{entityRegistry.getIcon(entityType, 12, IconStyleType.ACCENT)}</LogoIcon>
                    <PlatformText>{entityRegistry.getEntityName(entityType)}</PlatformText>
                </PlatformContentWrapper>
                <div style={{ display: 'flex', flexDirection: 'column', paddingTop: '5px', alignItems: 'start' }}>
                    <Heading>{heading}</Heading>
                    <Body>{subheading}</Body>
                    <Body>{suggest}</Body>
                </div>
            </TitleContainer>
        </PreviewContainer>
    );
};

export default NotFoundPreview;
