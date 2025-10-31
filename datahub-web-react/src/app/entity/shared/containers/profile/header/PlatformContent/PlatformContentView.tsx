import React from 'react';
import styled from 'styled-components';
import { Image, Typography } from 'antd';
import { Maybe } from 'graphql/jsutils/Maybe';
import { renderPADUStatusIcon } from '../../../../../../dataforge/shared';
import { capitalizeFirstLetterOnly } from '../../../../../../shared/textUtil';
import { ANTD_GRAY } from '@app/entity/shared/constants';
import ContainerLink from '@app/entity/shared/containers/profile/header/PlatformContent/ContainerLink';
import DatasetLink from '@app/entity/shared/containers/profile/header/PlatformContent/DatasetLink';
import {
    Ellipsis,
    ParentNodesWrapper as ParentContainersWrapper,
    StyledRightOutlined,
    StyledTooltip,
} from '@app/entity/shared/containers/profile/header/PlatformContent/ParentNodesView';
import ParentEntities from '@app/search/filters/ParentEntities';
import { useIsShowSeparateSiblingsEnabled } from '@app/useAppConfig';

import {Container, Dataset, DataProduct, DfSubscriptionBundle, Entity, EntityType} from '@types';
import {CertificationText, renderCertification} from "@app/dataforge/shared/certificationUtils";
import {IconStyleType} from "@app/entity/Entity";
import useEntityRegistry from "@app/useEntityRegistry";

export const LogoIcon = styled.span`
    display: flex;
    gap: 4px;
    margin-right: 8px;
`;

export const PreviewImage = styled(Image)`
    max-height: 17px;
    width: auto;
    object-fit: contain;
    background-color: transparent;
`;

export const PADUImage = styled.img`
    padding-right: 4px;
`;

export const PADUText = styled.span`
    font-family: 'Enterprise Sans VF';
    font-size: 12px;
    font-weight: 700;
    line-height: 20px;
    text-align: left;
`;

export const PlatformContentWrapper = styled.div`
    display: flex;
    align-items: center;
    margin: 0 8px 6px 0;
    flex-wrap: nowrap;
    flex: 1;
`;

export const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 900;
    color: #000000D9 !important;
    white-space: nowrap;
    font-family: 'Enterprise Sans VF';
    display: flex;
    align-items: center;
`;

const PlatformDivider = styled.div`
    display: inline-block;
    padding-left: 8px;
    margin-right: 8px;
    border-right: 1px solid ${ANTD_GRAY[4]};
    height: 18px;
    vertical-align: text-top;
`;

const NamespaceText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    color: ${ANTD_GRAY[7]};
`;

const StyledSpan = styled.span`
    display: flex;
    align-items: center;
`;

export function getParentContainerNames(containers?: Maybe<Container>[] | null) {
    let parentNames = '';
    if (containers) {
        [...containers].reverse().forEach((container, index) => {
            if (container?.properties) {
                if (index !== 0) {
                    parentNames += ' > ';
                }
                parentNames += container.properties.name;
            }
        });
    }
    return parentNames;
}

interface Props {
    platformName?: string;
    platformLogoUrl?: Maybe<string>;
    platformNames?: Maybe<string>[];
    platformLogoUrls?: Maybe<string>[];
    entityLogoComponent?: JSX.Element;
    instanceId?: string;
    typeIcon?: JSX.Element;
    entityType?: string;
    dataProductData?: DataProduct;
    subscriptionData?: DfSubscriptionBundle | null;
    parentContainers?: Maybe<Container>[] | null;
    parentEntities?: Entity[] | null;
    parentContainersRef: React.RefObject<HTMLDivElement>;
    namespace?: Array<string>;
    areContainersTruncated: boolean;
    PADUTerm?: Maybe<string>;
    parentDataset?: Dataset;
}

function PlatformContentView(props: Props) {
    const {
        parentEntities,
        platformName,
        platformLogoUrl,
        platformNames,
        platformLogoUrls,
        entityLogoComponent,
        instanceId,
        subscriptionData,
        typeIcon,
        entityType,
        dataProductData,
        parentContainers,
        parentContainersRef,
        namespace,
        areContainersTruncated,
        PADUTerm,
        parentDataset,
    } = props;

    const directParentContainer = parentContainers && parentContainers[0];
    const remainingParentContainers = parentContainers && parentContainers.slice(1, parentContainers.length);
    const entityRegistry = useEntityRegistry();

    const shouldShowSeparateSiblings = useIsShowSeparateSiblingsEnabled();
    const showSiblingPlatformLogos = !shouldShowSeparateSiblings && !!platformLogoUrls;
    const showSiblingPlatformNames = !shouldShowSeparateSiblings && !!platformNames;

    const uniquePlatformNames: string[] = Array.from(new Set(platformNames || [])) as string[];
    const uniquePlatformLogoUrls =
        uniquePlatformNames.map((name: string) => platformLogoUrls?.[(platformNames as string[])?.indexOf(name)]) || [];

    const renderPlatformTextContent = () => {
        if (entityType === "Subscription") {
            return (
                <>
                    <span style={{ marginRight: '4px' }}>{entityType}</span>
                    <span style={{ color: 'lightgrey' }}>|</span>{' '}
                    {typeIcon && <span style={{ marginLeft: '4px' }}><LogoIcon>{entityRegistry.getIcon(EntityType.DataProduct, 12, IconStyleType.ACCENT)}</LogoIcon></span>}
                    {' '}
                    {[
                        ...new Set(
                            subscriptionData?.info?.associatedSubscriptions
                                ?.map(sub => sub.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name)
                                .filter(name => name)
                        )
                    ].length || 0} Data Products
                </>
            );
        }
        return entityType;
    };

    return (
        <PlatformContentWrapper>
            {typeIcon && <LogoIcon>{typeIcon}</LogoIcon>}
            <PlatformText>{renderPlatformTextContent()}</PlatformText>
            {(!!platformName || !!instanceId || !!parentContainers?.length || !!parentEntities?.length) && (
                <PlatformDivider />
            )}
            {platformName && (
                <LogoIcon>
                    {!platformLogoUrl && entityLogoComponent}
                    {!!platformLogoUrl && (
                        <>
                            <PreviewImage preview={false} src={platformLogoUrl} alt={platformName} />
                            <PlatformText>
                                {!!platformName && capitalizeFirstLetterOnly(platformName)}
                                {(directParentContainer || instanceId) && (
                                    <StyledRightOutlined data-testid="right-arrow" />
                                )}
                            </PlatformText>
                        </>
                    )}
                </LogoIcon>
            )}
            {uniquePlatformLogoUrls && uniquePlatformLogoUrls.length > 0 && <PlatformDivider />}
            {!!uniquePlatformLogoUrls &&
                uniquePlatformLogoUrls?.length === uniquePlatformNames?.length &&
                uniquePlatformNames.length > 0 &&
                uniquePlatformLogoUrls.map((platformLogoUrlsEntry, idx) => (
                    <LogoIcon>
                        <PreviewImage preview={false} src={platformLogoUrlsEntry || ''} alt={platformName} />
                        <PlatformText>{capitalizeFirstLetterOnly(uniquePlatformNames[idx])}</PlatformText>
                    </LogoIcon>
                ))}

            {instanceId && (
                <PlatformText>
                    {instanceId}
                    {(directParentContainer || (namespace && namespace?.length > 0)) && (
                        <StyledRightOutlined data-testid="right-arrow" />
                    )}
                </PlatformText>
            )}
            <StyledTooltip
                title={getParentContainerNames(parentContainers)}
                overlayStyle={areContainersTruncated ? {} : { display: 'none' }}
            >
                {areContainersTruncated && <Ellipsis>...</Ellipsis>}
                <ParentContainersWrapper ref={parentContainersRef}>
                    {remainingParentContainers &&
                        remainingParentContainers.map((container) => (
                            <span key={container?.urn}>
                                <ContainerLink container={container} />
                                <StyledRightOutlined data-testid="right-arrow" />
                            </span>
                        ))}
                </ParentContainersWrapper>
                {directParentContainer && <ContainerLink container={directParentContainer} />}
            </StyledTooltip>
            {namespace && namespace?.length > 0 && (
                <>
                    {namespace.map((path, index) => (
                        <StyledSpan key={index}>
                            <NamespaceText>{path}</NamespaceText>
                            {index < namespace.length - 1 && <StyledRightOutlined data-testid="right-arrow" />}
                        </StyledSpan>
                    ))}
                </>
            )}
            {parentDataset && (
                <span>
                    <StyledRightOutlined data-testid="right-arrow" />
                    <DatasetLink parentDataset={parentDataset} />
                </span>
            )}
            <ParentEntities parentEntities={parentEntities || []} numVisible={3} />
            {PADUTerm && (
                <>
                    <PlatformDivider />
                    <PADUImage src={renderPADUStatusIcon(PADUTerm)} alt={PADUTerm} />
                    <PADUText>{PADUTerm}</PADUText>
                </>
            )}
            <PlatformDivider />
            {dataProductData && (
                <CertificationText>{renderCertification(dataProductData?.certificationScore?.scoreCards?.at(0)?.qualityScore || '')}</CertificationText>
            )}
        </PlatformContentWrapper>
    );
}

export default PlatformContentView;
