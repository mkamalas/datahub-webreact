import React, { ReactNode, useState } from 'react';
import { Button, Divider, Modal, Tag, Tooltip, Typography } from 'antd';
import { Link } from 'react-router-dom';
import styled from 'styled-components/macro';
import { DeleteOutlined, EditOutlined } from '@ant-design/icons';
import { ANTD_GRAY } from '../../entity/shared/constants';
import { Container, CorpUser, DataProduct, Deprecation, DfSubscription, Domain, Entity, EntityType, EntityPath, GlobalTags, GlossaryTerms, Health, Maybe, MemberInfo, Owner, ParentContainersResult, SearchInsight } from '../../../types.generated';
import { PreviewType } from '../../entity/Entity';
import { useEntityData } from '../../entity/shared/EntityContext';
import useContentTruncation from '../../shared/useContentTruncation';
import { getUniqueOwners } from '../../preview/utils';
import PlatformContentView from '../../entity/shared/containers/profile/header/PlatformContent/PlatformContentView';
import SearchTextHighlighter from '../../search/matches/SearchTextHighlighter';
import { DeprecationPill } from '../../entity/shared/components/styled/DeprecationPill';
import ExternalUrlButton from '../../entity/shared/ExternalUrlButton';
import { getNumberWithOrdinal } from '../../entity/shared/utils';
import EntityCount from '../../entity/shared/containers/profile/header/EntityCount';
import EntityPaths from '../../preview/EntityPaths/EntityPaths';
import NoMarkdownViewer from '../../entity/shared/components/styled/StripMarkdownText';
import { DataProductLink } from '../../shared/tags/DataProductLink';
import TagTermGroup from '../../shared/tags/TagTermGroup';
import { ExpandedActorGroup } from '../../entity/shared/components/styled/ExpandedActorGroup';
import { EntityHealth } from '../../entity/shared/containers/profile/header/EntityHealth';
import { extractAndFilterDatasetDetails } from '../../entity/shared/tabs/Dataset/DataAccessPolicies/DataAccessPoliciesTab';

const PreviewContainer = styled.div`
    display: flex;
    width: 100%;
    justify-content: space-between;
    align-items: center;
`;

const LeftColumn = styled.div<{ rightColumnWidth: boolean, deleteColumnWidth: boolean }>`
    max-width: ${(props) => (props.rightColumnWidth ? '100%' : props?.deleteColumnWidth ? '40%' : '60%')};
`;

const DeleteColumn = styled.div`
    max-width: 10%;
    display: flex;
    justify-content: flex-end;
`;

const RightColumn = styled.div`
    max-width: 40%;
    display: flex;
    justify-content: flex-end;
`;

const TitleContainer = styled.div`
    margin-bottom: 5px;
    line-height: 30px;

    .entityCount {
        margin-bottom: 2px;
    }
`;

const EntityTitleContainer = styled.div`
    display: flex;
    align-items: center;
`;

const DeletedButton = styled.div`
    display: flex;
    position: relative;
    bottom: 6px;
    height: 24px;
    margin-left: -3px;
    padding: 0px 5px;
    justify-content: center;
    align-items: center;
    gap: 4px;
    width: 100px;
    font-color: #d63d43;
    border-radius: 100px;
    border: 1px solid var(--hcpui-library-red-red-400, #D63D43);
    background: var(--hcpui-library-neutrals-white, #FFF);  
`

const EntityTitle = styled(Typography.Text)<{ $titleSizePx?: number 
    $color?: string}>`
    display: block;
    ${(props) => props.$color === undefined && `
    &&&:hover {
        text-decoration: underline;
    }
    `}

    &&& {
        margin-right 8px;
        font-size: ${(props) => props.$titleSizePx || 16}px;
        vertical-align: middle;
        color: #0066F5;
        height: 32px;
        font-style: normal;  
        font-weight: 700;
        font-size: 18px;
        line-height: 32px;
        font-family: Arial;
    }
    overflow: hidden;
    text-overflow: ellipsis; 
`;

const CardEntityTitle = styled(EntityTitle)`
    max-width: 350px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`;

const PlatformText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 700;
    color: ${ANTD_GRAY[7]};
`;

const PlatformDivider = styled.div`
    display: inline-block;
    padding-left: 10px;
    margin-right: 10px;
    border-right: 1px solid ${ANTD_GRAY[4]};
    height: 21px;
    vertical-align: text-top;
`;

const DescriptionContainer = styled.div`
    margin-top: 5px;
    color: #556573;
    font-family: "Enterprise Sans VF";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 16px;
    padding-bottom: 12px;
    span ~ span {
        padding-left: 10px;
    }
`;

const UniqueIdContainer = styled.div`
    color: #556573;
    font-family: "Enterprise Sans VF";
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 16px;
`;

const TagContainer = styled.div`
    display: inline-flex;
    margin-left: 0px;
    margin-top: 3px;
    flex-wrap: wrap;
    margin-right: 8px;
`;

const TagSeparator = styled.div`
    margin: 2px 8px 0 0;
    height: 17px;
    border-right: 1px solid #cccccc;
`;

const InsightContainer = styled.div`
    margin-top: 12px;
`;

const InsightsText = styled(Typography.Text)`
    font-size: 12px;
    line-height: 20px;
    font-weight: 600;
    color: ${ANTD_GRAY[7]};
`;

const InsightIconContainer = styled.span`
    margin-right: 4px;
`;

const UserListContainer = styled.div`
    display: flex;
    flex-direction: column;
    justify-content: right;
    margin-right: 8px;
`;

const UserListDivider = styled(Divider)`
    padding: 4px;
    height: auto;
`;

const UserListTitle = styled(Typography.Text)`
    text-align: right;
    margin-bottom: 10px;
    padding-right: 12px;
`;

const TechicalNameContainer = styled.div`
    display: block;
    padding-top: 0px;
    margin-bottom: 10px;
    color: #1b2f41;
    font-family: Arial;
    font-size: 16px;
    font-style: normal;
    font-weight: 400;
    line-height: 18px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
`;

const UniqueIdSpan = styled.span`
    font-family: "Enterprise Sans VF";
    line-height: 20px;
`;

interface Props {
    entityType: EntityType; //Optum Customized Code
    name: string;
    urn: string;
    isRemoved?: boolean;
    uniqueId?: string;
    logoUrl?: string;
    logoComponent?: JSX.Element;
    url: string;
    description?: string;
    subscriptionData?: DfSubscription | null;
    type?: string;
    typeIcon?: JSX.Element;
    platform?: string;
    platformInstanceId?: string;
    platforms?: Maybe<string | undefined>[];
    logoUrls?: Maybe<string | undefined>[];
    qualifier?: string | null;
    tags?: GlobalTags;
    owners?: Array<Owner> | null;
    adminUsers?: Array<Maybe<MemberInfo>> | null
    deprecation?: Deprecation | null;
    topUsers?: Array<CorpUser> | null;
    externalUrl?: string | null;
    entityTitleSuffix?: React.ReactNode;
    subHeader?: React.ReactNode;
    snippet?: React.ReactNode;
    insights?: Array<SearchInsight> | null;
    glossaryTerms?: GlossaryTerms;
    editableSchemaMetadata?: any; //Optum Customized Code
    container?: Container;
    domain?: Domain | undefined | null;
    domains?: Domain[] | undefined | null;
    dataProduct?: DataProduct | undefined | null;
    entityCount?: number;
    displayAssetCount?: boolean;
    dataTestID?: string;
    titleSizePx?: number;
    onClick?: () => void;
    // this is provided by the impact analysis view. it is used to display
    // how the listed node is connected to the source node
    degree?: number;
    parentContainers?: ParentContainersResult | null;
    parentEntities?: Entity[] | null;
    previewType?: Maybe<PreviewType>;
    paths?: EntityPath[];
    technicalName?: string;
    newWindow?: boolean;
    health?: Health[];
    showDeleteButton?: boolean;
    onDelete?: (urn: string, name: string) => void;
    diffMap: Map<string, string>;
    datasetDcapDetails?: any[];
}

export default function DefaultPreviewCard({
    entityType,
    name,
    urn,
    isRemoved,
    uniqueId,
    logoUrl,
    logoComponent,
    url,
    description,
    subscriptionData,
    type,
    typeIcon,
    platform,
    platformInstanceId,
    // TODO(Gabe): support qualifier in the new preview card
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    qualifier,
    tags,
    owners,
    adminUsers,
    topUsers,
    subHeader,
    snippet,
    insights,
    glossaryTerms,
    editableSchemaMetadata,
    domain,
    domains,
    dataProduct,
    container,
    deprecation,
    entityCount,
    displayAssetCount,
    titleSizePx,
    dataTestID,
    externalUrl,
    entityTitleSuffix,
    onClick,
    degree,
    parentContainers,
    parentEntities,
    platforms,
    logoUrls,
    previewType,
    paths,
    technicalName,
    newWindow,
    health,
    showDeleteButton,
    onDelete,
    diffMap,
    datasetDcapDetails = [],
}: Props) {
    // sometimes these lists will be rendered inside an entity container (for example, in the case of impact analysis)
    // in those cases, we may want to enrich the preview w/ context about the container entity
    const { entityData } = useEntityData();
    const insightViews: Array<ReactNode> = [
        ...(insights?.map((insight) => (
            <>
                <InsightIconContainer>{insight.icon}</InsightIconContainer>
                <InsightsText>{insight.text}</InsightsText>
            </>
        )) || []),
    ];
    const hasGlossaryTerms = !!glossaryTerms?.terms?.length;
    const hasTags = !!tags?.tags?.length;
    if (snippet) {
        insightViews.push(snippet);
    }
    const [descriptionExpanded, setDescriptionExpanded] = useState(false);

    const { contentRef, isContentTruncated } = useContentTruncation(container);

    const onPreventMouseDown = (event) => {
        event.preventDefault();
        event.stopPropagation();
    };

    const handleDelete = () => {
        if (onDelete) {
            return onDelete(urn, name);
        }
    };

    const shouldShowRightColumn = (topUsers && topUsers.length > 0) || (owners && owners.length > 0) || (adminUsers && adminUsers.length > 0);
    const uniqueOwners = getUniqueOwners(owners);

    const PADUTerm =
    glossaryTerms?.terms?.find(
        (term) =>
            term.term?.urn.includes('urn:li:glossaryTerm:padurating') && !term.term?.urn?.toLowerCase()?.includes('pending'),
    )?.term?.properties?.name || '';

    //Optum Customized Code - starts
    let hasDataAccessPolicies = false;
    if (
        entityType === EntityType.Dataset &&
        Array.isArray(datasetDcapDetails) &&
        urn
    ) {
        hasDataAccessPolicies = datasetDcapDetails.some((ds) => ds.urn === urn);
    }
    //Optum Customized Code - ends

    return (
        <>
            <PreviewContainer data-testid={dataTestID} onMouseDown={onPreventMouseDown}>
                <LeftColumn key='left-column' rightColumnWidth={!shouldShowRightColumn} deleteColumnWidth={!showDeleteButton}>
                    <TitleContainer>
                        {isRemoved && (
                            <DeletedButton>
                                <Button type="text" style={{
                                    fontSize: '12px',
                                    fontStyle: 'normal',
                                    fontWeight: 400,
                                    color: 'var(--hcpui-library-red-red-400, #D63D43)'
                                }}>
                                    <Tooltip title="Dataset was deleted from the source platform">
                                        Source deleted
                                    </Tooltip>
                                </Button>
                            </DeletedButton>
                        )}
                        {diffMap && Array.from(diffMap.entries()).map(([key, value]) => (
                            urn === value && (
                                <>
                                    {key.startsWith('Added') && (
                                            <Tag style={{ borderColor: '#52C41A', color: '#52C41A' }}>Added</Tag>
                                    )}
                                    {key.startsWith('Source Deleted') && (
                                        <Tag style={{ borderColor: '#FAAD14', color: '#FAAD14' }}>Source Deleted</Tag>
                                    )}
                                    {key.startsWith('Missing Owners') && (
                                        <Tag style={{ borderColor: '#CF1322', color: '#CF1322' }}>Missing Owners</Tag>
                                    )}
                                    {key.startsWith('Removed') && (
                                        <Tag style={{ borderColor: '#00000073', color: '#00000073' }}>Removed</Tag>
                                    )}
                                </>
                            )
                        ))}
                        {/* Optum Customized Code - starts */}
                        {hasDataAccessPolicies && (
                            <Tag style={{ borderColor: '#1890FF', color: '#1890FF' }}>
                                Data Access Policies
                            </Tag>
                        )}
                        {/* Optum Customized Code - ends */}
                        <PlatformContentView
                            platformName={platform}
                            platformLogoUrl={logoUrl}
                            platformNames={platforms}
                            platformLogoUrls={logoUrls}
                            entityLogoComponent={logoComponent}
                            instanceId={platformInstanceId}
                            typeIcon={typeIcon}
                            subscriptionData={subscriptionData}
                            entityType={type}
                            parentContainers={parentContainers?.containers}
                            parentEntities={parentEntities}
                            parentContainersRef={contentRef}
                            areContainersTruncated={isContentTruncated}
                            PADUTerm={PADUTerm}
                        />
                        <EntityTitleContainer>
                            {url != '' ? (
                                <Link
                                to={url}
                                style={{
                                    overflow: 'hidden',
                                    textOverflow: 'ellipsis',
                                }}
                                target={(newWindow && '_blank') || ''}
                            >
                                {previewType === PreviewType.HOVER_CARD ? (
                                    <CardEntityTitle onClick={onClick} $titleSizePx={titleSizePx}>
                                        {name || ' '}
                                    </CardEntityTitle>
                                ) : (
                                    <EntityTitle onClick={onClick} $titleSizePx={titleSizePx}>
                                        <SearchTextHighlighter field="name" text={name || ''} />
                                    </EntityTitle>
                                )}
                                </Link>
                            ):(
                                <EntityTitle $titleSizePx={titleSizePx} $color='808080'>
                                        {name || ' '}
                                </EntityTitle>
                            )}
                            {deprecation?.deprecated && (
                                <DeprecationPill deprecation={deprecation} urn="" showUndeprecate={false} />
                            )}
                            {health && health.length > 0 ? <EntityHealth baseUrl={url} health={health} /> : null}
                            {externalUrl && (
                                <ExternalUrlButton
                                    externalUrl={externalUrl}
                                    platformName={platform}
                                    entityUrn={urn}
                                    entityType={type}
                                />
                            )}
                            {entityTitleSuffix}
                        </EntityTitleContainer>
                        {degree !== undefined && degree !== null && (
                            <Tooltip
                                title={`This entity is a ${getNumberWithOrdinal(degree)} degree connection to ${
                                    entityData?.name || 'the source entity'
                                }`}
                            >
                                <PlatformText>{getNumberWithOrdinal(degree)}</PlatformText>
                            </Tooltip>
                        )}
                        {!!degree && entityCount && <PlatformDivider />}
                        <EntityCount entityCount={entityCount} displayAssetsText={displayAssetCount} />
                    </TitleContainer>
                    {paths && paths.length > 0 && <EntityPaths paths={paths} resultEntityUrn={urn || ''} />}
                    {technicalName && technicalName?.length > 0 && (
                        <TechicalNameContainer>{technicalName}</TechicalNameContainer>
                    )}
                    {uniqueId && uniqueId.length > 0 && (
                        <UniqueIdContainer>
                            <Typography.Text>
                                <UniqueIdSpan>{uniqueId}</UniqueIdSpan>
                            </Typography.Text>
                        </UniqueIdContainer>
                    )}
                    {description && description.length > 0 && (
                        <DescriptionContainer>
                            <NoMarkdownViewer
                                limit={350}
                                shouldWrap={previewType === PreviewType.HOVER_CARD}
                                readMore={
                                    previewType === PreviewType.HOVER_CARD ? (
                                        <Typography.Link
                                            onClickCapture={(e) => {
                                                onPreventMouseDown(e);
                                                setDescriptionExpanded(!descriptionExpanded);
                                            }}
                                        >
                                            {descriptionExpanded ? 'Show Less' : 'Show More'}
                                        </Typography.Link>
                                    ) : undefined
                                }
                                customRender={(text) => <SearchTextHighlighter field="description" text={text} />}
                            >
                                {description}
                            </NoMarkdownViewer>
                        </DescriptionContainer>
                    )}
                    {subscriptionData && (
                        <DescriptionContainer>
                            <span><b>Data Product: </b> {subscriptionData?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.name  || ''} {' '}
                        {subscriptionData?.dfSubscriptionMVP?.dataProductModality?.dataProduct?.properties?.productVersion || ''}</span>
                            <span><b>Resource Group: </b>{subscriptionData?.hcdpIdentity?.info?.resourceGroupAlias || ''}</span>
                            <span><b>Access Group: </b>{subscriptionData?.hcdpIdentity?.info?.dataAccessGroupName}</span>
                        </DescriptionContainer>
                    )}
                    {(dataProduct || domain || domains || hasGlossaryTerms || hasTags) && (
                        <TagContainer>
                            {/* if there's a domain and dataProduct, show dataProduct */}
                            {dataProduct && <DataProductLink dataProduct={dataProduct} />}
                            {!dataProduct && domain && <TagTermGroup domain={domain} maxShow={3} />}
                            {!dataProduct && domains && <TagTermGroup domains={domains} maxShow={3} />}
                            {(dataProduct || domain || domains) && hasGlossaryTerms && <TagSeparator />}
                            {hasGlossaryTerms && <TagTermGroup uneditableGlossaryTerms={glossaryTerms} maxShow={3} />}
                            {((hasGlossaryTerms && hasTags) || ((dataProduct || domain) && hasTags)) && <TagSeparator />}
                            {hasTags && <TagTermGroup uneditableTags={tags} maxShow={3} />}
                        </TagContainer>
                    )}
                    {subHeader}
                    {insightViews.length > 0 && (
                        <InsightContainer>
                            {insightViews.map((insightView, index) => (
                                <span>
                                    {insightView}
                                    {index < insightViews.length - 1 && <PlatformDivider />}
                                </span>
                            ))}
                        </InsightContainer>
                    )}
                </LeftColumn>
                {shouldShowRightColumn && (
                    <RightColumn key='right-column'>
                        {topUsers && topUsers?.length > 0 && (
                            <>
                                <UserListContainer>
                                    <UserListTitle strong>Top Users</UserListTitle>
                                    <div>
                                        <ExpandedActorGroup actors={topUsers} max={2} />
                                    </div>
                                </UserListContainer>
                            </>
                        )}
                        {(topUsers?.length || 0) > 0 && (uniqueOwners?.length || 0) > 0 && (
                            <UserListDivider type="vertical" />
                        )}
                        {uniqueOwners && uniqueOwners?.length > 0 && (
                            <UserListContainer>
                                <UserListTitle strong>Owners</UserListTitle>
                                <div>
                                    <ExpandedActorGroup actors={uniqueOwners.map((owner) => owner.owner)} max={2} />
                                </div>
                            </UserListContainer>
                        )}
                        {adminUsers && adminUsers?.length > 0 && (
                            <UserListContainer>
                                <UserListTitle strong>Admins</UserListTitle>
                                <div>
                                    <ExpandedActorGroup actors={adminUsers.map((admin) => admin?.user)} max={2} />
                                </div>
                            </UserListContainer>
                        )}
                    </RightColumn>
                )}
            </PreviewContainer>
            { showDeleteButton && (
                <DeleteColumn> 
                    <Button
                        type="link"
                        // disabled={!isProductVersionEnabled && modifiedProduct?.productStatus === 'PUBLISHED'}
                        className="dataset-delete-row"
                        onClick={() => handleDelete()}
                        icon={<DeleteOutlined />}
                    />
                </DeleteColumn> )}
        </>
    );
}
