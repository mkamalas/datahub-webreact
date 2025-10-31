import { DownOutlined, UpOutlined } from "@ant-design/icons";
import MDEditor from '@uiw/react-md-editor';
import { Button, Checkbox, Col, Divider, Form, Image, Row, message } from 'antd';
import { useContext, useState } from 'react';
import { useHistory } from 'react-router';
import styled from 'styled-components/macro';
import { useCreateDataAssetMutation, useUpdateDataAssetMutation } from '../../../graphql/dataAsset.generated';
import EditIcon from '../../../images/Edit-icon-blue.svg';
import { BusinessIntelligenceReportType, BusinessIntelligenceReportsMetadataInput, DataAssetStatus, EntityType, InstitutionalMemoryMetadataUpdate, OwnershipType, TermAssociationUpdate } from '../../../types.generated';
import analytics, { EntityActionType, EventType } from '../../analytics';
import { useMutationUrn } from '../../entity/shared/EntityContext';
import { EditorReviewPage } from '../../shared/EditorReviewPage';
import { ConfirmationModal, NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { ListLink } from '../components/DataForgeReportList';
import { DataRestrictionAttestation } from '../components/DataRestrictionAttestation';
import { OwnerPreview } from '../components/OwnerPreview';
import TagTermGroup from '../components/tags/TagTermGroup';
import { createOwnerUpdateList } from '../productRegistration/ProductContext';
import { GetDomainSubDomains, GetDomainUrns } from '../shared';
import DataAssetContext, { formInputRules, useEditedDataAsset, useOriginalDataAsset, validateDataAsset } from './DataAssetContext';
import './DataAssetRegistrationPage.less';

const LogoImage = styled(Image)`
    display: inline-block;
    height: 10px;
`;
LogoImage.defaultProps = {
    preview: false,
};

const getGlossaryTerms = (values): TermAssociationUpdate[] => {
    const terms = [] as TermAssociationUpdate[];
    const defaultMetadataWriterAudit = {
        locked: true,
        writer: 'ui',
    };
    // add additional terms added
    values?.terms?.terms?.map((newTerm) => {
        terms.push({
            term: {
                termUrn: newTerm?.term?.urn,
            },
        } as TermAssociationUpdate);
        return terms;
    });

    if (values?.hasPHIData === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.ProtectedHealthInformation(PHI)`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }

    if (values?.hasPIIData === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.PersonallyIdentifiableInformation(PII)`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }

    // lob []
    if (values?.lob && values?.lob.length > 0) {
        for (let i = 0; i < values?.lob.length; i++) {
            terms.push({
                term: {
                    termUrn: JSON.parse(values?.lob[i]).urn,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
    }

    // population []
    if (values?.population && values?.population.length > 0) {
        for (let i = 0; i < values?.population.length; i++) {
            terms.push({
                term: {
                    termUrn: JSON.parse(values?.population[i]).urn,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
        }
    }

    // ApplicationID []
    if (values?.appID) {
        values?.appID?.forEach((app) => {
            terms.push({
                term: {
                    termUrn: JSON.parse(app?.value != undefined ? app?.value : app)?.urn,
                    metadataWriterAudit: defaultMetadataWriterAudit,
                },
            } as TermAssociationUpdate);
         })
    }

    // PADU
    if (values?.padu && values?.padu?.length > 0) {
        terms.push({
            term: {
                termUrn: JSON.parse(values?.padu)?.urn,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }

    // restrictions
    if (values?.hasOffshore === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.OffshoreRestricted`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.hasExternalAccess === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.ExternalRestrictions`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.deIdentificationQ === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.DeidentificationRestrictions`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.aggregationQ === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.AggregationRestrictions`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.researchQ === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.ResearchRestrictions`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.hasPCIData === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.PaymentCardIndustry(PCI)`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.confidentialProprietaryQ === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.ConfidentialProprietary`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    } else {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.PublicData`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    if (values?.licensedQ === 'true') {
        terms.push({
            term: {
                termUrn: `urn:li:glossaryTerm:Classifications.Licensed`,
                metadataWriterAudit: defaultMetadataWriterAudit,
            },
        } as TermAssociationUpdate);
    }
    return terms;
};

export const SubmitDataAsset = async (
    values,
    user,
    isDraft,
    setActiveTabKey,
    history,
    dataAssetMutation,
    urn,
    clearChanges,
    originalDataAsset,
    refetch,
    origin,
    setSaving?,
    mutationUrn?,
) => {
    try {
        if (!user?.corpUser.urn) {
            message.error('You must be logged in!');
            return;
        }
        setSaving?.(true);
        const isUpdate = urn !== 'new';
        const terms = getGlossaryTerms(values);
        const inputProfileLinks = [] as InstitutionalMemoryMetadataUpdate[];
        const inputProfileReports = [] as BusinessIntelligenceReportsMetadataInput[];
        const dataProducts = values?.dataProducts 
            ? values?.dataProducts?.map((dataProduct) => {
                return JSON.parse(dataProduct)?.urn;
            })
            : null;
            let assetStatusInput = DataAssetStatus.Published;
            if (originalDataAsset?.dataAssetStatus === DataAssetStatus.Published) {
                assetStatusInput = DataAssetStatus.Published;
            } else {
                assetStatusInput = DataAssetStatus.PendingApproval;
            }

        // add profile links
        values?.profileLinks?.map((profileLink) => {
            inputProfileLinks.push({
                url: profileLink?.url,
                description: profileLink?.description,
                author: profileLink?.actor?.urn,
                createdAt: profileLink?.created?.time,
            } as InstitutionalMemoryMetadataUpdate);
        });
        // add profile reports
        values?.profileReports?.map((profileReport) => {
            inputProfileReports.push({
                url: profileReport?.url,
                label: profileReport?.label,
                reportType: profileReport?.reportType,
            } as BusinessIntelligenceReportsMetadataInput);
        });

        await dataAssetMutation ({
            refetchQueries: ['dataAsset'],
            variables: {
                urn,
                input: {
                    isUpdateFlow: isUpdate,
                    isDeidentificationRestrictionAttested: values?.isDeidentificationRestrictionAttested === true ? true : null,
                    isAggregationRestrictionAttested: values?.isAggregationRestrictionAttested === true ? true : null,
                    isResearchRestrictionAttested: values?.isResearchRestrictionAttested === true ? true : null,
                    isOffshoreRestrictionAttested: values?.isOffshoreRestrictionAttested === true ? true : null,
                    isExternalAccessAttested: values?.isExternalAccessAttested === true ? true : null,
                    dataAssetProperties: {
                        dataAssetStatus: isDraft? DataAssetStatus.Draft : assetStatusInput,
                        name: values?.name || '',
                        description: values?.description || '',
                        briefDescription: values?.briefDescription || '',
                        dataPlatformInstances: values?.platformInstance
                            ? values?.platformInstance?.map((instance) => ({
                                platform: JSON.parse(instance)?.platformUrn || '',
                                instance: JSON.parse(instance)?.platformInstanceUrn || '',
                                }))
                            : null,
                    },
                    dataProducts: [
                        ...dataProducts
                    ],
                    tags: values?.tags?.tags
                    ? {
                          tags: values?.tags?.tags?.map((tags) => ({
                              tag: { urn: tags.tag.urn, name: tags.tag.name },
                          })),
                      }
                    : null,
                    glossaryTerms: {
                        terms
                    },
                    ownership: {
                        owners: createOwnerUpdateList(values, user, isDraft? DataAssetStatus.Draft : DataAssetStatus.Published),
                    },
                    domains: [...GetDomainUrns(values?.domainSubDomains)],
                    ...isUpdate && {
                        createdAt: originalDataAsset?.createdAt,
                        createdBy: originalDataAsset?.createdBy,
                    },
                    profileLinks: inputProfileLinks,
                    businessIntelligenceReports: inputProfileReports
                }
            }
        });

        if (mutationUrn && originalDataAsset?.profileLinks?.length !== values?.profileLinks?.length) {
            analytics.event({
                type: EventType.EntityActionEvent,
                entityType: EntityType.DataAsset,
                entityUrn: mutationUrn,
                actionType: EntityActionType.UpdateLinks,
            });
        }
        if (mutationUrn && originalDataAsset?.profileReports?.length !== values?.profileReports?.length) {
            analytics.event({
                type: EventType.EntityActionEvent,
                entityType: EntityType.DataAsset,
                entityUrn: mutationUrn,
                actionType: EntityActionType.UpdateLinks,
            });
        }

        if (origin === 'asset-summary') {
            message.destroy();
            setSaving?.(false);
            message.success({ content: 'Updated!', duration: 2 });
            refetch().then(() => clearChanges());
            return;
        }
        message.destroy();
        setSaving?.(false);
        message.success({ content: 'Updated!', duration: 2 });

        if (urn === 'new') {
            history.push('/data-forge/datasets/dataAssets', { refresh: true, success: true });
        } else {
            refetch()
                .then(() => clearChanges())
                .then(history.push('/data-forge/datasets/dataAssets', { refresh: true, success: true }));
        }
    } catch (e: any) {
        setSaving?.(false);
        message.destroy();
        message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
    }
};

const getPaduRating = (value) => {
    return JSON.parse(value)?.name;
};

type DataAssetReviewAndSubmitProps = {
    setActiveTabKey?: any;
    allowEdit?: boolean;
};

export const DataAssetReviewAndSubmit = ({ setActiveTabKey, allowEdit }: DataAssetReviewAndSubmitProps) => {
    const [form] = Form.useForm();
    const modifiedDataAsset = useEditedDataAsset();
    const [modalVisible, setModalVisible] = useState(false);
    const [attested, setAttestation] = useState(false);
    const [showMoreDescription, setShowMoreDescription] = useState(false);
    const [showMoreBriefDescription, setShowMoreBriefDescription] = useState(false);
    const { original, changes, urn, clearChanges, refetch, changeTab, setSaving } = useContext(DataAssetContext);
    const history = useHistory();
    const originalDataAsset = useOriginalDataAsset();
    const [createDataAsset] = useCreateDataAssetMutation();
    const [updateDataAsset] = useUpdateDataAssetMutation();
    const user = useGetAuthenticatedUser();
    const enableDataProfile = user?.platformPrivileges?.enableDataProfile || false;
    const handleCancel = () => {
        message.error({ content: 'Data asset not published!', duration: 2 });
        setModalVisible(false);
    };

    function validateStep(modifiedDataAsset, step) {
        const errors = validateDataAsset(modifiedDataAsset, step);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return errors;
        }
        return [];
    }

    const onSubmit = async (values) => {
        let validationErrors: any = [];
        // validate individual tabs and show error messages. retain on review page, they could go back and fix the errors
        validationErrors = validateStep(modifiedDataAsset, 9);
        if (validationErrors.length === 0) {
            validationErrors += validateStep(modifiedDataAsset, 0);
            if (validationErrors.length === 0) {
                validationErrors += validateStep(modifiedDataAsset, 2);
            }
        }
        // if there are no errors, submit the data asset
        if (validationErrors.length === 0) {
            message.loading({ content: 'Updating...' });
            if (urn === 'new') {
                SubmitDataAsset(values, user, false, setActiveTabKey, history, createDataAsset, urn, clearChanges, originalDataAsset, refetch, 'registration', setSaving, useMutationUrn);
            } else {
                SubmitDataAsset(values, user, false, setActiveTabKey, history, updateDataAsset, urn, clearChanges, originalDataAsset, refetch, 'registration', setSaving, useMutationUrn);
            }
        }
        setModalVisible(false);
    };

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
        return value?.map((app) => {
            return `${JSON.parse(app).name}`;
        }).join(', ');
    };

    const EditButton = (obj) => {
        return (
            <Col>
                <div className="img-edit">
                    <Button
                        type="link"
                        onClick={() => {
                            changeTab(obj?.tabName);
                        }}
                    >
                    <img src={EditIcon} alt="edit" />
                    </Button>
                </div>
            </Col>
        );
    };

    const getDataProducts = (productsValue): JSX.Element => {
        return (
            <ol className='bulleted-list'>
                {productsValue?.map((product) => (
                    <li key={JSON.parse(product)?.displayName}>{JSON.parse(product)?.displayName}</li>
                ))}
            </ol>
        );
    };

    const attestRule = () => {
        return attested ? undefined : formInputRules.attestation;
    };

    const handleAttestation = (value) => {
        setAttestation(value?.target?.checked);
    };

    return (
        <>
            <div>
                <Form
                    form={form}
                    layout="vertical"
                >
                  <div className="AssetAdditionalFields">
                        <p className='form-sub-header'>Review: Main Information</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Application ID</Col>
                                <Col span={16}>{getApplicationsList(modifiedDataAsset?.appID)}</Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Asset name</Col>
                                <Col span={16}>{modifiedDataAsset?.name}</Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Brief asset description</Col>
                                <Col span={16}>
                                    {showMoreBriefDescription
                                        ? modifiedDataAsset?.briefDescription
                                        : `${modifiedDataAsset?.briefDescription.substring(0, 250)}`
                                    }
                                    <Button
                                        type="link"
                                        className="hyperlink"
                                        onClick={() => setShowMoreBriefDescription(!showMoreBriefDescription)}
                                    >
                                        { modifiedDataAsset?.briefDescription?.length > 250
                                            ? showMoreBriefDescription  ? 'Read less' : 'Read more'
                                            : ''
                                        }
                                    </Button>
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Domains & Subdomains</Col>
                                <Col span={16}>{GetDomainSubDomains(modifiedDataAsset?.domainSubDomains)}
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Data Products</Col>
                                <Col span={16}>{getDataProducts(modifiedDataAsset?.dataProducts)}</Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                        </div>
                        <br />
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Platform and instance</Col>
                                <Col span={16}>
                                    {getNameFromObject(modifiedDataAsset?.platformInstance)}
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>PADU rating</Col>
                                <Col span={16}>{getPaduRating(modifiedDataAsset?.padu)}</Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Population</Col>
                                <Col span={16}>{getNameFromObject(modifiedDataAsset?.population)}</Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Business owner</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.businessSteward?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.BusinessOwner,
                                            }}
                                        />
                                    ))}
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Technical owner</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.technicalOwner?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.TechnicalOwner,
                                            }}
                                        />
                                    ))}
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Technical steward</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.technicalSteward?.map((eachOwner) => (
                                        <OwnerPreview
                                            owner={{
                                                associatedUrn: urn,
                                                owner: JSON.parse(eachOwner || ''),
                                                type: OwnershipType.DataSteward,
                                            }}
                                        />
                                    ))}
                                </Col>
                                <EditButton tabName='mainInformation'/>
                            </Row>
                        </div>
                        <br />
                        <p className='form-sub-header'>Review: Data Use Categories</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Deidentification restrictions</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.deIdentificationQ === 'true' ? 'YES' : 'NO'}
                                </Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Aggregation restrictions</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.aggregationQ === 'true' ? 'YES' : 'NO'}
                                </Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Research restrictions</Col>
                                <Col span={16}>{modifiedDataAsset?.researchQ === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Offshore restrictions</Col>
                                <Col span={16}>{modifiedDataAsset?.hasOffshore === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>External access permitted</Col>
                                <Col span={16}>{modifiedDataAsset?.hasExternalAccess === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                        </div>
                        <br />
                        <p className='form-sub-header'>Review: Protected Information</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>PII Information</Col>
                                <Col span={16}>{modifiedDataAsset?.hasPIIData === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>PHI Information</Col>
                                <Col span={16}>{modifiedDataAsset?.hasPHIData === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Payment Card Industy Data</Col>
                                <Col span={16}>{modifiedDataAsset?.hasPCIData === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                        </div>
                        <br />
                        <p className='form-sub-header'>Review: Confidential Information</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Confidential or proprietary business information</Col>
                                <Col span={16}>{modifiedDataAsset?.confidentialProprietaryQ === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Licensed data</Col>
                                <Col span={16}>{modifiedDataAsset?.licensedQ === 'true' ? 'YES' : 'NO'}</Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                        </div>
                        {enableDataProfile && (
                            <>
                                <br />
                                <p className='form-sub-header'>Review: Data Profile</p>
                                <Divider className='form-divider-small'/>
                                <div className='summary-table'>
                                    <Row className='grey-header'>
                                        <Col span={7}>Input</Col>
                                        <Col>Value</Col>
                                    </Row>
                                    <Row>
                                        <Col style={{ width: '95%' }}>
                                            <Row className="input-review-row">
                                                <Col span={7}>Report type</Col>
                                                <Col span={16}>
                                                    <div>
                                                        {modifiedDataAsset?.profileReports?.map((link) => (
                                                            <>
                                                                {link.reportType ===
                                                                BusinessIntelligenceReportType.Mosaic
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
                                                        {modifiedDataAsset?.profileReports?.map((link) => (
                                                            <>
                                                                <ListLink
                                                                    href={link.url}
                                                                    target="_blank"
                                                                    rel="noreferrer"
                                                                >
                                                                    {link.url}
                                                                </ListLink>
                                                            </>
                                                        ))}
                                                    </div>
                                                </Col>
                                            </Row>
                                            <Row className="input-review-row">
                                                <Col span={7}>Report label</Col>
                                                <Col span={16}>
                                                    <div>
                                                        {modifiedDataAsset?.profileReports?.map((link) => (
                                                            <>{link?.label || '-'}</>
                                                        ))}
                                                    </div>
                                                </Col>
                                            </Row>
                                        </Col>
                                        <Col style={{ display: 'flex', alignItems: 'center' }}>
                                            <EditButton tabName="classifications" />
                                        </Col>
                                    </Row>
                                </div>
                            </>
                        )}
                        <br />
                        <p className='form-sub-header'>Review: Glossary Terms & Tags</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row className='grey-header'>
                                <Col span={7}>Input</Col>
                                <Col>Value</Col>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Glossary Terms</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.terms?.terms && (
                                        <TagTermGroup
                                            uneditableGlossaryTerms={modifiedDataAsset?.terms}
                                            canAddTerm={false}
                                            canAddTag={false}
                                            canRemove={false}
                                            entityUrn={urn}
                                            entityType={EntityType.DataProduct} // TODO: Change to DataAsset 
                                            refetch={refetch}
                                        />
                                    )}
                                </Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                            <Row className='input-review-row'>
                                <Col span={7}>Tags</Col>
                                <Col span={16}>
                                    {modifiedDataAsset?.tags?.tags && (
                                        <TagTermGroup
                                            uneditableTags={modifiedDataAsset?.tags}
                                            canAddTerm={false}
                                            canAddTag={false}
                                            canRemove={false}
                                            entityUrn={urn}
                                            entityType={EntityType.DataProduct} // TODO: Change to DataAsset
                                            refetch={refetch}
                                        />
                                    )}
                                </Col>
                                <EditButton tabName='classifications'/>
                            </Row>
                        </div>
                        <br />
                        <p className='form-sub-header'>Documentation Review</p>
                        <Divider className='form-divider-small'/>

                        {modifiedDataAsset?.isDescriptionJson ?
                            <div className="summary-table">
                                <Row className="grey-header">
                                    <Col span={7}>Section</Col>
                                    <Col>Value</Col>
                                </Row>
                                <Row className="input-review-row">
                                    <EditorReviewPage
                                        consolidatedValue={modifiedDataAsset?.description as string}
                                        itemProps={[
                                            { title: 'Overview' },
                                            { title: 'Business Value/Usage' },
                                            { title: 'Advantages' },
                                            { title: 'Home Page Link' },
                                            { title: "Data Dictionary Link" },
                                            { title: "Source Systems / Lineage" },
                                            { title: "Data Access and Use" },
                                            { title: "Data Limitations" },
                                            { title: "History (Time Period)" },
                                            { title: "Data Freshness" },
                                            { title: "Volume/# of lives" },
                                            { title: "Other Useful Links", },
                                            { title: "Support Process / Feedback", }
                                        ]}
                                        onClick={() => {
                                            changeTab("documentation");
                                        }
                                        }
                                        readOnly={false} // review later
                                    />
                                </Row>
                            </div> : <div className='summary-table'>
                                <Row className='grey-header'>
                                    <Col span={8}>Content</Col>
                                </Row>
                                <Row className='input-review-row'>
                                    <Col span={23}>
                                        <div className="product-description">
                                            <MDEditor.Markdown
                                                source={
                                                    showMoreDescription
                                                        ? modifiedDataAsset?.description
                                                        : `${modifiedDataAsset?.description?.substring(0, 150)}`
                                                }
                                            />
                                        </div>
                                    </Col>
                                    <EditButton tabName='documentation' />
                                </Row>
                                <Row className='input-review-row'>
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
                            </div>}
                        <br />
                        <p className='form-sub-header'>Data owner attestation</p>
                        <Divider className='form-divider-small'/>
                        <div className='summary-table'>
                            <Row>
                                <Col>&nbsp;&nbsp;&nbsp;</Col>
                                <Col>
                                    <Form.Item
                                    name="attestation"
                                    rules={attestRule()}
                                    tooltip='I attest that this Data Asset registration contains accurate information, to the best of my knowledge
                                    I will amend this registration as needed to ensure this information continues to support the Data Discovery process
                                    for UHG employees. I will  ensure proper updates are made to the Data Asset as the asset matures or changes 
                                    (e.g. - Additional sub domains data added to the Asset, or a new access policy being implemented).'
                                    >
                                        <Checkbox onChange={(value) => handleAttestation(value)} disabled={!allowEdit}>
                                            <p className="attestation-text">
                                                I attest that this Data Asset registration contains accurate information,
                                                to the best of my knowledge I will amend this registration as needed to ensure this
                                                information continues to support the Data Discovery process for UHG employees.
                                                I will ensure proper updates are made to the Data Asset as the asset matures or changes 
                                                (e.g. - Additional sub domains data added to the Asset, or a new access policy being 
                                                implemented).                                               
                                            </p>
                                            <DataRestrictionAttestation entity={modifiedDataAsset} type='Data Asset'/>
                                        </Checkbox>
                                    </Form.Item>
                                </Col>
                            </Row>
                        </div>
                        <br />
                    </div>
                    <div className="button-section-bottom-review-submit">
                        <NewStyledButton
                            isPrimary={false}
                            baseColor="#0066F5"
                            onClick={() => changeTab('classifications')}
                            className='back-button'
                            id='register-data-asset-review-back'
                        >
                            Back
                        </NewStyledButton>
                        <NewStyledButton
                            isPrimary
                            baseColor="#0066F5"
                            type="primary"
                            htmlType="submit"
                            onClick={() => attested ? setModalVisible(true) : setModalVisible(false)}
                            className='submit-button'
                            id='register-data-asset-review-submit'
                        >
                            Submit
                        </NewStyledButton>
                    </div>
                </Form>
            </div>

            <ConfirmationModal
                visible={modalVisible}
                keyboard
                closable
                onCancel={handleCancel}
                okButtonProps={{ hidden: true }}
                cancelButtonProps={{ hidden: true }}
                footer={[
                    <NewStyledButton
                        isPrimary={false}
                        baseColor="#0066f5"
                        key="cancelDataAsset"
                        onClick={handleCancel}
                        id='register-data-asset-review-cancel-confirm'
                    >
                        Cancel
                    </NewStyledButton>,
                    <NewStyledButton
                        isPrimary
                        baseColor="#0066f5"
                        key="submitDataAsset"
                        onClick={() => onSubmit({ ...original, ...changes })}
                        hidden={!allowEdit}
                        id='register-data-asset-review-submit-confirm'
                    >
                        Submit
                    </NewStyledButton>,
                ]}
            >
                <h1 className="modal-title">Submission</h1>
                <p className="modal-content">
                    Are you sure you want to submit this data asset?
                </p>
            </ConfirmationModal>
        </>
    );
};
