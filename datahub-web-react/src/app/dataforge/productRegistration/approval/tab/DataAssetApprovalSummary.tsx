import { DownOutlined, UpOutlined } from '@ant-design/icons';
import MDEditor from '@uiw/react-md-editor';
import { Button, Col, Divider, Row } from 'antd';
import { useMemo, useState } from 'react';
import styled from 'styled-components/macro';
import { useUpdateDataAssetMutation } from '../../../../../graphql/dataAsset.generated';
import EditIcon from '../../../../../images/Edit-icon-blue.svg';
import { BusinessIntelligenceReportType, DataAsset, DataAssetStatus, EntityType, OwnershipType } from '../../../../../types.generated';
import { useEntityContext, useMutationUrn } from '../../../../entity/shared/EntityContext';
import { EditorReviewPage } from '../../../../shared/EditorReviewPage';
import useEntityRegistry from '../../../../useEntityRegistry';
import { useGetAuthenticatedUser } from '../../../../useGetAuthenticatedUser';
import { ListLink } from '../../../components/DataForgeReportList';
import { OwnerPreview } from '../../../components/OwnerPreview';
import TagTermGroup from '../../../components/tags/TagTermGroup';
import { DataAssetClassification } from '../../../dataAssetRegistration/DataAssetClassification';
import DataAssetContext, {
    DataAsset as DataAssetType,
    queryResultToDataAsset,
} from '../../../dataAssetRegistration/DataAssetContext';
import { DataAssetDocumentation } from '../../../dataAssetRegistration/DataAssetDocumentation';
import { DataAssetMainInformation } from '../../../dataAssetRegistration/DataAssetMainInformation';
import { SubmitDataAsset } from '../../../dataAssetRegistration/DataAssetReviewAndSubmit';
import { GetDomainSubDomains, dataAssetItempProps, isJsonString } from '../../../shared';
const Container = styled.div`
    padding: 20px;
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    align-self: stretch;
`;

const Header = styled.div`
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: space-between;
`;

const ASSET_SUMMARY = 'asset-summary';

const DataAssetApprovalSummary = () => {
    const user = useGetAuthenticatedUser();
    const enableDataProfile = user?.platformPrivileges?.enableDataProfile || false;

    const { entityData, refetch, loading } = useEntityContext();

    const entityRegistry = useEntityRegistry();

    const urn = entityData?.urn || '';

    const isApprovalDenied = (entityData as DataAsset)?.properties?.dataAssetStatus === DataAssetStatus.Denied || false;

    const isOwner =
        (entityData as DataAsset)?.ownership?.owners?.some((owner) => {
            return owner?.owner?.urn === user?.corpUser?.urn;
        }) || false;

    const allowEdit = isOwner || false;
    const readOnly = !isOwner || isApprovalDenied;

    const [showMoreDescription, setShowMoreDescription] = useState<boolean>(false);
    const [showMoreBriefDescription, setShowMoreBriefDescription] = useState<boolean>(false);

    const dataAsset = queryResultToDataAsset(entityData as DataAsset, entityRegistry);

    const getApplicationsList = (value) => {
        if (value === null || value === undefined) {
            return '';
        }
        return (
            <ol className="bulleted-list">
                {value?.map((app) => (
                    <li key={JSON.parse(app?.value || app)?.name}>
                        {JSON.parse(app?.value || app)?.name} {JSON.parse(app?.value || app)?.description}
                    </li>
                ))}
            </ol>
        );
    };

    const getNameFromObject = (value) => {
        return value
            ?.map((app) => {
                return `${JSON.parse(app).name}`;
            })
            .join(', ');
    };

    const getDataProducts = (productsValue): JSX.Element => {
        return (
            <ol className="bulleted-list">
                {productsValue?.map((product) => (
                    <li key={JSON.parse(product)?.displayName}>{JSON.parse(product)?.displayName}</li>
                ))}
            </ol>
        );
    };

    const [showMainInfoEditableTab, setShowMainInfoEditableTab] = useState<boolean>(false);
    const [showDocumentationEditableTab, setShowDocumentationEditableTab] = useState<boolean>(false);
    const [showDataAssetClassificationEditableTab, setShowDataAssetClassificationEditableTab] =
        useState<boolean>(false);

    const dataAssetOriginal = useMemo<DataAssetType | undefined>(() => {
        return queryResultToDataAsset(entityData as DataAsset, entityRegistry);
    }, [urn, entityData, user]);

    const [saving, setSaving] = useState(false);
    const [changes, setChanges] = useState<Partial<DataAssetType>>({});

    const [updateDataAsset] = useUpdateDataAssetMutation();
    const mutationUrn = useMutationUrn();

    const handleNextClick = () => {
        setShowDocumentationEditableTab(
            (showDocumentationEditableTab) => !showDocumentationEditableTab,
        );
        SubmitDataAsset(
            {
                ...dataAssetOriginal,
                ...changes,
            },
            user,
            false,
            '',
            null,
            updateDataAsset,
            entityData?.urn,
            () => setChanges({}),
            dataAssetOriginal,
            refetch,
            ASSET_SUMMARY,
        );
    };

    const SummaryTable = () => (
        <div className="summary-table">
            {isJsonString(dataAsset?.description as string) ? <div>
                <Row className="grey-header">
                    <Col span={7}>Section</Col>
                    <Col>Value</Col>
                </Row>
                <Row className="input-review-row">

                    <EditorReviewPage
                        consolidatedValue={dataAsset?.description as string}
                        itemProps={dataAssetItempProps}
                        onClick={() => { }}
                        readOnly={true} // review later
                    />
                </Row>
            </div> : (
                <div>
                    <Row className="grey-header">
                        <Col span={8}>Content</Col>
                    </Row>
                    <Row className="input-review-row">
                        <Col span={23}>
                            <div className="product-description">
                                <MDEditor.Markdown
                                    source={
                                        showMoreDescription
                                            ? dataAsset?.description
                                            : `${dataAsset?.description?.substring(0, 150)}`
                                    }
                                />
                            </div>
                        </Col>
                    </Row>
                    <Row className="input-review-row">
                        <Col span={23}>
                            <Button
                                type="link"
                                className="read-more-less"
                                onClick={() => setShowMoreDescription(!showMoreDescription)}
                                icon={showMoreDescription ? <DownOutlined /> : <UpOutlined />}
                            >
                                {showMoreDescription ? 'Show less' : 'Show All'}
                            </Button>
                        </Col>
                    </Row>
                </div>)
            }
        </div>
    );

    return (
        <DataAssetContext.Provider
            value={{
                urn,
                raw: entityData as DataAsset,
                original: dataAssetOriginal,
                changes,
                refetch,
                loading,
                saving,
                setSaving: (newSaving) => {
                    setSaving(newSaving);
                },
                changeTab: () => {
                    () => { };
                },
                clearChanges: () => {
                    setChanges({});
                },
                updateRootField: (k, v) => {
                    const merged = { ...dataAssetOriginal, ...changes };
                    if (merged?.[k] !== v) {
                        setChanges({
                            ...changes,
                            [k]: v,
                        });
                    }
                },
                updateDataset: (newChanges) => {
                    setChanges({
                        ...changes,
                        ...newChanges,
                    });
                },
                resetRootField: (k) => {
                    const { ...newChanges } = changes;
                    delete newChanges[k];
                    setChanges(newChanges);
                },
            }}
        >
            <Container>
                <Header>
                    <p className="form-sub-header">Main Information</p>
                    {!readOnly && (
                        <Button
                            type="link"
                            onClick={() => {
                                setShowMainInfoEditableTab((showMainInfoEditableTab) => !showMainInfoEditableTab);
                            }}
                        >
                            <img src={EditIcon} alt="edit" />
                        </Button>
                    )}
                </Header>
                <Divider className="form-divider-large" />
                {showMainInfoEditableTab ? (
                    <DataAssetMainInformation
                        allowEdit={allowEdit}
                        onNextClick={() => {
                            setShowMainInfoEditableTab((showMainInfoEditableTab) => !showMainInfoEditableTab);
                            SubmitDataAsset(
                                {
                                    ...dataAssetOriginal,
                                    ...changes,
                                },
                                user,
                                false,
                                '',
                                null,
                                updateDataAsset,
                                entityData?.urn,
                                () => setChanges({}),
                                dataAssetOriginal,
                                refetch,
                                ASSET_SUMMARY,
                            );
                        }}
                        origin={ASSET_SUMMARY}
                        handleCancel={() => { }}
                    />
                ) : (
                    <>
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Application ID</Col>
                                <Col span={16}>{getApplicationsList(dataAsset?.appID)}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Asset name</Col>
                                <Col span={16}>{dataAsset?.name}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Brief asset description</Col>
                                <Col span={16}>
                                    {showMoreBriefDescription
                                        ? dataAsset?.briefDescription
                                        : `${dataAsset?.briefDescription.substring(0, 250)}`}
                                    <Button
                                        type="link"
                                        className="hyperlink"
                                        onClick={() => setShowMoreBriefDescription(!showMoreBriefDescription)}
                                    >
                                        {showMoreBriefDescription ? 'Read less' : 'Read more'}
                                    </Button>
                                </Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Domains & Subdomains</Col>
                                <Col span={16}>{GetDomainSubDomains(dataAsset?.domainSubDomains)}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Data Products</Col>
                                <Col span={16}>{getDataProducts(dataAsset?.dataProducts)}</Col>
                            </Row>
                        </div>
                        <br />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Platform and instance</Col>
                                <Col span={16}>{getNameFromObject(dataAsset?.platformInstance)}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>PADU rating</Col>
                                <Col span={16}>{getNameFromObject(dataAsset?.padu)}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Population</Col>
                                <Col span={16}>{getNameFromObject(dataAsset?.population)}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Business owner</Col>
                                <Col span={16}>
                                    {dataAsset?.businessSteward?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.BusinessOwner,
                                            }}
                                        />
                                    ))}
                                </Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Technical owner</Col>
                                <Col span={16}>
                                    {dataAsset?.technicalOwner?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.TechnicalOwner,
                                            }}
                                        />
                                    ))}
                                </Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Technical steward</Col>
                                <Col span={16}>
                                    {dataAsset?.technicalSteward?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.DataSteward,
                                            }}
                                        />
                                    ))}
                                </Col>
                            </Row>
                        </div>
                    </>
                )}
                <br />
                <br />
                <Header>
                    <p className="form-sub-header">Data Use Categories</p>
                    {!readOnly && (
                        <Button
                            type="link"
                            onClick={() => {
                                setShowDataAssetClassificationEditableTab(
                                    (showDataAssetClassificationEditableTab) => !showDataAssetClassificationEditableTab,
                                );
                            }}
                        >
                            <img src={EditIcon} alt="edit" />
                        </Button>
                    )}
                </Header>
                <Divider className="form-divider-large" />
                {showDataAssetClassificationEditableTab ? (
                    <DataAssetClassification
                        allowEdit={allowEdit}
                        onNextClick={() => {
                            setShowDataAssetClassificationEditableTab(
                                (showDataAssetClassificationEditableTab) => !showDataAssetClassificationEditableTab,
                            );
                            SubmitDataAsset(
                                {
                                    ...dataAssetOriginal,
                                    ...changes,
                                },
                                user,
                                false,
                                '',
                                null,
                                updateDataAsset,
                                entityData?.urn,
                                () => setChanges({}),
                                dataAssetOriginal,
                                refetch,
                                ASSET_SUMMARY,
                                null,
                                mutationUrn,
                            );
                        }}
                        origin={ASSET_SUMMARY}
                        handleCancel={() => { }}
                    />
                ) : (
                    <>
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Deidentification restrictions</Col>
                                <Col span={16}>{dataAsset?.deIdentificationQ === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Aggregation restrictions</Col>
                                <Col span={16}>{dataAsset?.aggregationQ === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Research restrictions</Col>
                                <Col span={16}>{dataAsset?.researchQ === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Offshore restrictions</Col>
                                <Col span={16}>{dataAsset?.hasOffshore === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>External access permitted</Col>
                                <Col span={16}>{dataAsset?.hasExternalAccess === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                        </div>
                        <br />
                        <br />
                        <Header>
                            <p className="form-sub-header">Protected Information</p>
                            {!readOnly && (
                                <Button
                                    type="link"
                                    onClick={() => {
                                        setShowDataAssetClassificationEditableTab(
                                            (showDataAssetClassificationEditableTab) =>
                                                !showDataAssetClassificationEditableTab,
                                        );
                                    }}
                                >
                                    <img src={EditIcon} alt="edit" />
                                </Button>
                            )}
                        </Header>
                        <Divider className="form-divider-large" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>PII Information</Col>
                                <Col span={16}>{dataAsset?.hasPIIData === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>PHI Information</Col>
                                <Col span={16}>{dataAsset?.hasPHIData === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Payment Card Industy Data</Col>
                                <Col span={16}>{dataAsset?.hasPCIData === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                        </div>
                        <br />
                        <br />
                        <Header>
                            <p className="form-sub-header">Confidential Information</p>
                            {!readOnly && (
                                <Button
                                    type="link"
                                    onClick={() => {
                                        setShowDataAssetClassificationEditableTab(
                                            (showDataAssetClassificationEditableTab) =>
                                                !showDataAssetClassificationEditableTab,
                                        );
                                    }}
                                >
                                    <img src={EditIcon} alt="edit" />
                                </Button>
                            )}
                        </Header>
                        <Divider className="form-divider-large" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Confidential or proprietary business information</Col>
                                <Col span={16}>{dataAsset?.confidentialProprietaryQ === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Licensed data</Col>
                                <Col span={16}>{dataAsset?.licensedQ === 'true' ? 'YES' : 'NO'}</Col>
                            </Row>
                        </div>

                        <br />
                        <br />
                        {enableDataProfile && (
                            <>
                                <Header>
                                    <p className="form-sub-header">Data Profile</p>
                                    {!readOnly && (
                                        <Button
                                            type="link"
                                            onClick={() => {
                                                setShowDataAssetClassificationEditableTab(
                                                    (showDataAssetClassificationEditableTab) =>
                                                        !showDataAssetClassificationEditableTab,
                                                );
                                            }}
                                        >
                                            <img src={EditIcon} alt="edit" />
                                        </Button>
                                    )}
                                </Header>
                                <Divider className='form-divider-small'/>
                                <div className='summary-table'>
                                    <Row className='grey-header'>
                                        <Col span={7}>Input</Col>
                                        <Col>Value</Col>
                                    </Row>
                                    <Row className="input-review-row">
                                        <Col span={7}>Report type</Col>
                                        <Col span={16}>
                                            <div>
                                                {dataAsset?.profileReports?.map((link) => (
                                                    <>
                                                        {link.reportType === BusinessIntelligenceReportType.Mosaic
                                                            ? 'Mosaic'
                                                            : 'Custom'}
                                                    </>
                                                ))}
                                            </div>
                                        </Col>
                                    </Row>
                                    <Row className="input-review-row">
                                        <Col span={7}>Report URL</Col>
                                        <Col span={16}>
                                            <div
                                                style={{
                                                    color: '#0066F5',
                                                }}
                                            >
                                                {dataAsset?.profileReports?.map((link) => (
                                                    <ListLink href={link.url} target="_blank" rel="noreferrer">
                                                        {link.url}
                                                    </ListLink>
                                                ))}
                                            </div>
                                        </Col>
                                    </Row>
                                    <Row className="input-review-row">
                                        <Col span={7}>Report label</Col>
                                        <Col span={16}>
                                            <div>
                                                {dataAsset?.profileReports?.map((link) => (
                                                    <>{link?.label || '-'}</>
                                                ))}
                                            </div>
                                        </Col>
                                    </Row>
                                </div>
                            </>
                        )}

                        <br />
                        <br />

                        <Header>
                            <p className="form-sub-header">Glossary Terms & Tags</p>
                            {!readOnly && (
                                <Button
                                    type="link"
                                    onClick={() => {
                                        setShowDataAssetClassificationEditableTab(
                                            (showDataAssetClassificationEditableTab) =>
                                                !showDataAssetClassificationEditableTab,
                                        );
                                    }}
                                >
                                    <img src={EditIcon} alt="edit" />
                                </Button>
                            )}
                        </Header>
                        <Divider className="form-divider-large" />
                        <div className="summary-table">
                            <Row className="grey-header">
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Glossary Terms</Col>
                                <Col span={16}>
                                    {dataAsset?.terms?.terms && (
                                        <TagTermGroup
                                            uneditableGlossaryTerms={dataAsset?.terms}
                                            canAddTerm={false}
                                            canAddTag={false}
                                            canRemove={false}
                                            entityUrn={urn}
                                            entityType={EntityType.DataProduct} // TODO: Change to DataAsset
                                            refetch={refetch}
                                        />
                                    )}
                                </Col>
                            </Row>
                            <Row className="input-review-row">
                                <Col span={7}>Tags</Col>
                                <Col span={16}>
                                    {dataAsset?.tags?.tags && (
                                        <TagTermGroup
                                            uneditableTags={dataAsset?.tags}
                                            canAddTerm={false}
                                            canAddTag={false}
                                            canRemove={false}
                                            entityUrn={urn}
                                            entityType={EntityType.DataProduct} // TODO: Change to DataAsset
                                            refetch={refetch}
                                        />
                                    )}
                                </Col>
                            </Row>
                        </div>
                    </>
                )}
                <br />
                <br />
                <Header>
                    <p className="form-sub-header">Documentation</p>
                    {!readOnly && (
                        <Button
                            type="link"
                            onClick={() => {
                                setShowDocumentationEditableTab(
                                    (showDocumentationEditableTab) => !showDocumentationEditableTab,
                                );
                            }}
                        >
                            <img src={EditIcon} alt="edit" />
                        </Button>
                    )}
                </Header>
                <Divider className="form-divider-large" />
                {showDocumentationEditableTab ? (
                    <DataAssetDocumentation
                        allowEdit={allowEdit}
                        onNextClick={handleNextClick}
                        origin={ASSET_SUMMARY}
                        handleCancel={() => { }}
                    />
                ) : (
                    <SummaryTable />
                )}

                <br />
                <br />
            </Container>
        </DataAssetContext.Provider>
    );
};

export default DataAssetApprovalSummary;
