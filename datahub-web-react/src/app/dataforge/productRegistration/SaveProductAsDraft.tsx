import { useApolloClient } from '@apollo/client';
import { message, Modal } from 'antd';
import { useContext } from 'react';
import { useHistory } from 'react-router';
import {
    useCreateHcpDataProductMutation,
    useUpdateHcpDataProductMutation,
} from '../../../graphql/dataproduct.generated';
import {
    BusinessIntelligenceReportsMetadataInput,
    InstitutionalMemoryMetadataUpdate,
    ProductAccess,
    ProductStatus,
    TagAssociationUpdate,
    TermAssociationUpdate,
} from '../../../types.generated';
import { NewStyledButton } from '../../shared/styleUtils';
import { useGetAuthenticatedUser } from '../../useGetAuthenticatedUser';
import { GetDomainUrns } from '../shared';
import DataProductContext, {
    checkDuplicateProduct,
    createOwnerUpdateList,
    groupByInstance,
    useEditedDataProduct,
    useOriginalDataProduct,
    validateDataProduct,
} from './ProductContext';
import './ProductRegistrationPage.less';

type Props = {
    urn: string;
    visible: boolean;
    onClose: () => void;
    latestDPUrn: string;
};
export const saveProductDraft = async (
    urn,
    history,
    updateDataProduct,
    modifiedProduct,
    originalProduct,
    user,
    client,
    clearChanges,
    refetch,
    latestDPUrn,
) => {
    try {
        if (!user?.corpUser.urn) {
            message.error('You must be logged in!');
            return;
        }
        let bDuplicateName = false;
        if (modifiedProduct?.name?.toLowerCase().trim() !== originalProduct?.name?.toLowerCase().trim()) {
            bDuplicateName = await checkDuplicateProduct(client, modifiedProduct?.name.trim()).then((result) => result);
        }
        const errors = validateDataProduct(modifiedProduct, 0, bDuplicateName);
        if (errors.length > 0) {
            const errorHtml = errors.join(`<br />`);
            message.error({ content: <span dangerouslySetInnerHTML={{ __html: errorHtml }} /> });
            return;
        }
        const updateUrn = urn;

        const terms = [] as TermAssociationUpdate[];
        const tags = [] as TagAssociationUpdate[];
        const inputProfileLinks = [] as InstitutionalMemoryMetadataUpdate[];
        const inputProfileReports = [] as BusinessIntelligenceReportsMetadataInput[];
        // add additional terms added
        modifiedProduct?.terms?.terms?.map((newTerm) => {
            terms.push({
                term: {
                    termUrn: newTerm?.term?.urn,
                },
            } as TermAssociationUpdate);
            return terms;
        });

        // add additional tags added
        modifiedProduct?.tags?.tags?.map((newTag) => {
            tags.push({
                tag: {
                    urn: newTag?.tag?.urn,
                    name: newTag?.tag?.name,
                },
            } as TagAssociationUpdate);
            return tags;
        });
        // add profile links
        modifiedProduct?.profileLinks?.map((profileLink) => {
            inputProfileLinks.push({
                url: profileLink?.url,
                description: profileLink?.description,
                author: profileLink?.actor?.urn,
                createdAt: profileLink?.created?.time,
            } as InstitutionalMemoryMetadataUpdate);
        });
        // add profile reports
        modifiedProduct?.profileReports?.map((profileReport) => {
            inputProfileReports.push({
                url: profileReport?.url,
                reportType: profileReport?.reportType,
                label: profileReport?.label,
            } as BusinessIntelligenceReportsMetadataInput);
        });

        if (modifiedProduct.isUAISCompatible === 'true') {
            tags.push({
                tag: {
                    urn: 'urn:li:tag:UAIS Compatible',
                    name: 'UAIS Compatible',
                },
            } as TagAssociationUpdate);
        } else if (modifiedProduct.isUAISCompatible === 'false') {
            tags.push({
                tag: {
                    urn: 'urn:li:tag:Not UAIS Compatible',
                    name: 'Not UAIS Compatible',
                },
            } as TagAssociationUpdate);
        }

        if (modifiedProduct.subpackage) {
            terms.push({
                term: {
                    termUrn: JSON.parse(modifiedProduct.subpackage).urn,
                },
            } as TermAssociationUpdate);
        }

        if (modifiedProduct?.hcpPackage) {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Package.${modifiedProduct.hcpPackage}`,
                },
            } as TermAssociationUpdate);
        }

        if (modifiedProduct.hasPHIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ProtectedHealthInformation(PHI)`,
                },
            } as TermAssociationUpdate);
        }

        if (modifiedProduct.hasPIIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PersonallyIdentifiableInformation(PII)`,
                },
            } as TermAssociationUpdate);
        }

        // lob []
        if (modifiedProduct.lob && modifiedProduct.lob.length > 0) {
            for (let i = 0; i < modifiedProduct.lob.length; i++) {
                terms.push({
                    term: {
                        termUrn: JSON.parse(modifiedProduct.lob[i]).urn,
                    },
                } as TermAssociationUpdate);
            }
        }

        // population []
        if (modifiedProduct.population && modifiedProduct.population.length > 0) {
            for (let i = 0; i < modifiedProduct.population.length; i++) {
                terms.push({
                    term: {
                        termUrn: JSON.parse(modifiedProduct.population[i]).urn,
                    },
                } as TermAssociationUpdate);
            }
        }

        // ApplicationID
        if (modifiedProduct.appID) {
            terms.push({
                term: {
                    termUrn: JSON.parse(modifiedProduct.appID).urn,
                },
            } as TermAssociationUpdate);
        }

        // hasOffshore - urn:li:glossaryTerm:Classifications.offshore
        if (modifiedProduct.hasOffshore === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.OffshoreRestricted`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.hasExternalAccess === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ExternalRestrictions`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.deIdentificationQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.DeidentificationRestrictions`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.aggregationQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.AggregationRestrictions`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.researchQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ResearchRestrictions`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.hasPCIData === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PaymentCardIndustry(PCI)`,
                },
            } as TermAssociationUpdate);
        }
        if (modifiedProduct.confidentialProprietaryQ === 'true') {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.ConfidentialProprietary`,
                },
            } as TermAssociationUpdate);
        } else {
            terms.push({
                term: {
                    termUrn: `urn:li:glossaryTerm:Classifications.PublicData`,
                },
            } as TermAssociationUpdate);
        }

        if (modifiedProduct?.MovementServicesQ === 'true' && modifiedProduct?.MovementServicesTools && Array.isArray(modifiedProduct.MovementServicesTools)) {
            modifiedProduct.MovementServicesTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.dataIngestionQ === 'true' && modifiedProduct?.dataIngestionTools && Array.isArray(modifiedProduct.dataIngestionTools)) {
            modifiedProduct.dataIngestionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.dataTransformationQ === 'true' && modifiedProduct?.dataTransformationTools && Array.isArray(modifiedProduct.dataTransformationTools)) {
            modifiedProduct.dataTransformationTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.dataOrchestrationQ === 'true' && modifiedProduct?.dataOrchestrationTools && Array.isArray(modifiedProduct.dataOrchestrationTools)) {
            modifiedProduct.dataOrchestrationTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.dataQualityQ === 'true' && modifiedProduct?.dataQualityTools && Array.isArray(modifiedProduct.dataQualityTools)) {
            modifiedProduct.dataQualityTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.dataProtectionQ === 'true' && modifiedProduct?.dataProtectionTools && Array.isArray(modifiedProduct.dataProtectionTools)) {
            modifiedProduct.dataProtectionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.monitoringQ === 'true' && modifiedProduct?.monitoringTools && Array.isArray(modifiedProduct.monitoringTools)) {
            modifiedProduct.monitoringTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        if (modifiedProduct?.masterDataRestrictionQ === 'true' && modifiedProduct?.masterDataRestrictionTools && Array.isArray(modifiedProduct.masterDataRestrictionTools)) {
            modifiedProduct.masterDataRestrictionTools.forEach(tool => {
                terms.push({
                    term: {
                        termUrn: JSON.parse(tool).urn,
                    },
                } as TermAssociationUpdate);
            });
        }

        const instanceGroup = groupByInstance(modifiedProduct?.datasets);
        const prodResult = await updateDataProduct({
            refetchQueries: ['dataProduct'],
            variables: {
                urn: updateUrn,
                input: {
                    ownership: {
                        owners: createOwnerUpdateList(modifiedProduct, user, ProductStatus.Draft),
                    },
                    modalities: {
                        modalities: Object.keys(instanceGroup)?.map((instance) => {
                            return {
                                datasets: instanceGroup[instance]?.map((ds) => JSON.parse(ds).urn || ''),
                                platformInstance: {
                                    platform: JSON.parse(instanceGroup[instance][0])?.platform,
                                    instance: JSON.parse(instanceGroup[instance][0])?.platformInstanceUrn || '',
                                },
                                roleUrns:
                                    modifiedProduct?.modalities?.[
                                        JSON.parse(instanceGroup[instance][0])?.platformInstanceUrn
                                    ]?.map((role) => JSON.parse(role)?.urn) || [],
                            };
                        }),
                    },
                    attestations:{
                        enterpriseDataMovementServices: modifiedProduct?.MovementServicesQ === 'true',
                        dataIngestionTools: modifiedProduct?.dataIngestionQ === 'true',
                        dataTransformationTools: modifiedProduct?.dataTransformationQ === 'true',
                        dataOrchestrationTools: modifiedProduct?.dataOrchestrationQ === 'true',
                        dataQualityTools: modifiedProduct?.dataQualityQ === 'true',
                        dataProtectionTools: modifiedProduct?.dataProtectionQ === 'true',
                        telemetryTools: modifiedProduct?.monitoringQ === 'true',
                        medallionArchitecture: modifiedProduct?.medallionArchitectureQ === 'true',
                        icebergFormat: modifiedProduct?.icebergFormatQ === 'true',
                        externalTables: modifiedProduct?.cloudStorageQ === 'true',
                        upstreamDURs: modifiedProduct?.businessOwnerQ === 'true',
                        securityScore: modifiedProduct?.securityScoreQ === 'true',
                        subscriptionRequired: modifiedProduct?.subscriptionRequiredQ === 'true',
                        masterDataRestriction: modifiedProduct?.masterDataRestrictionQ === 'true',
                        fineGrainedAuth: modifiedProduct?.platformSecurityQ === 'true',
                        enterpriseDataMovementServicesInfo: (modifiedProduct?.MovementServicesQ === 'true' && Array.isArray(modifiedProduct?.MovementServicesTools)) 
                            ? modifiedProduct.MovementServicesTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        dataIngestionToolsInfo: (modifiedProduct?.dataIngestionQ === 'true' && Array.isArray(modifiedProduct?.dataIngestionTools)) 
                            ? modifiedProduct.dataIngestionTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        dataTransformationToolsInfo: (modifiedProduct?.dataTransformationQ === 'true' && Array.isArray(modifiedProduct?.dataTransformationTools)) 
                            ? modifiedProduct.dataTransformationTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        dataOrchestrationToolsInfo: (modifiedProduct?.dataOrchestrationQ === 'true' && Array.isArray(modifiedProduct?.dataOrchestrationTools)) 
                            ? modifiedProduct.dataOrchestrationTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        dataQualityToolsInfo: (modifiedProduct?.dataQualityQ === 'true' && Array.isArray(modifiedProduct?.dataQualityTools)) 
                            ? modifiedProduct.dataQualityTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        dataProtectionToolsInfo: (modifiedProduct?.dataProtectionQ === 'true' && Array.isArray(modifiedProduct?.dataProtectionTools)) 
                            ? modifiedProduct.dataProtectionTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        telemetryToolsInfo: (modifiedProduct?.monitoringQ === 'true' && Array.isArray(modifiedProduct?.monitoringTools)) 
                            ? modifiedProduct.monitoringTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                        upstreamDURsInfo: (modifiedProduct?.businessOwnerQ === 'true' && modifiedProduct?.subscriptionID) 
                            ? modifiedProduct.subscriptionID.split(',').map(id => id.trim()).filter(id => id)
                            : [],
                        masterDataRestrictionInfo: (modifiedProduct?.masterDataRestrictionQ === 'true' && Array.isArray(modifiedProduct?.masterDataRestrictionTools)) 
                            ? modifiedProduct.masterDataRestrictionTools.map(tool => JSON.parse(tool).urn) 
                            : [],
                    },
                    propertiesUpdate: {
                        productName: modifiedProduct?.name || '',
                        briefDescription: modifiedProduct?.briefDescription || '',
                        description: modifiedProduct?.description || '',
                        productStatus: ProductStatus.Draft,
                        productAccess:
                            modifiedProduct.productAccess === 'true' ||
                            modifiedProduct.productAccess === ProductAccess.Public
                                ? ProductAccess.Public
                                : ProductAccess.Private,
                        isDeidentificationRestrictionAttested:
                            modifiedProduct.isDeidentificationRestrictionAttested === true ? true : null,
                        isAggregationRestrictionAttested:
                            modifiedProduct.isAggregationRestrictionAttested === true ? true : null,
                        isResearchRestrictionAttested:
                            modifiedProduct.isResearchRestrictionAttested === true ? true : null,
                        isOffshoreRestrictionAttested:
                            modifiedProduct.isOffshoreRestrictionAttested === true ? true : null,
                        isExternalAccessAttested: modifiedProduct.isExternalAccessAttested === true ? true : null,
                    },
                    dataAssetUrns: modifiedProduct?.dataAssets 
                        ? modifiedProduct?.dataAssets?.map((dataAsset) => {
                            return JSON.parse(dataAsset)?.urn;
                        })
                        : null,
                    globalTags: {
                        tags,
                    },
                    glossaryTerms: {
                        terms,
                    },
                    profileLinks: inputProfileLinks,
                    businessIntelligenceReports: inputProfileReports,
                    domain: [...GetDomainUrns(modifiedProduct?.domainSubDomains)],
                    previousUrn: latestDPUrn || '',
                    accessUpdateOnly: false,
                },
            },
        });

        if (urn === 'new') {
            message.success({ content: 'Updated!', duration: 2 });
            history.push('/data-forge/datasets/myProduct', { refresh: true });
        } else {
            message.success({ content: 'Updated!', duration: 2 });
            refetch()
                .then(() => clearChanges())
                .then(() => history.push('/'));
        }
    } catch (e: any) {
        message.destroy();
        message.error({ content: `Update Failed! \n ${e.message || ''}`, duration: 2 });
    }
};
export const SaveProductAsDraft = ({ urn, visible, onClose, latestDPUrn }: Props) => {
    const history = useHistory();
    const { clearChanges, refetch } = useContext(DataProductContext);
    const [updateDataProduct] =
        !latestDPUrn || urn === 'new' || urn === latestDPUrn
            ? useCreateHcpDataProductMutation()
            : useUpdateHcpDataProductMutation();
    const modifiedProduct = useEditedDataProduct();
    const originalProduct = useOriginalDataProduct();
    const user = useGetAuthenticatedUser();
    const client = useApolloClient();
    const onSave = () => {
        onClose();
        saveProductDraft(
            urn,
            history,
            updateDataProduct,
            modifiedProduct,
            originalProduct,
            user,
            client,
            clearChanges,
            refetch,
            latestDPUrn,
        );
    };
    return (
        <Modal open={visible} keyboard onCancel={onClose} className="SaveAsDraft" footer={null}>
            <h1 className="modal-title">Save as Draft</h1>
            <p className="modal-content">
                You can find your draft to finish later on the registered product page. It will be removed after 30
                days.
            </p>
            <div
                style={{
                    display: 'flex',
                    gap: '10px',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    marginTop: '20px',
                }}
            >
                <NewStyledButton
                    isPrimary={false}
                    baseColor="#0066F5"
                    onClick={onClose}
                    id="register-product-save-draft-cancel"
                >
                    Cancel
                </NewStyledButton>
                <NewStyledButton isPrimary baseColor="#0066F5" onClick={onSave} id="register-product-save-draft-submit">
                    Submit
                </NewStyledButton>
            </div>
        </Modal>
    );
};